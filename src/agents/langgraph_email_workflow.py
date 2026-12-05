"""
LangGraph Email Generation Workflow
Multi-agent pipeline: Research -> Write -> Subject -> Quality Review

Uses OpenAI (or NVIDIA NIM) as the LLM backend with LangGraph orchestration.
"""

import os
import json
import time
import logging
from typing import TypedDict, Dict, Any, List, Optional

from langgraph.graph import StateGraph, END

try:
    from langchain_openai import ChatOpenAI
except ImportError:
    ChatOpenAI = None

try:
    from nvidia_nim import NIM
except ImportError:
    NIM = None

from .ai_prompts import (
    get_prompt, get_email_prompt,
    LEAD_RESEARCH_SYSTEM, LEAD_RESEARCH_USER,
    EMAIL_GENERATION_SYSTEM,
    SUBJECT_GENERATION_SYSTEM, SUBJECT_GENERATION_USER,
    QUALITY_REVIEW_SYSTEM, QUALITY_REVIEW_USER,
)

logger = logging.getLogger(__name__)

LLM_PROVIDER = os.getenv("LLM_PROVIDER", "openai").lower()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
NIM_API_KEY = os.getenv("NIM_API_KEY", "")
NIM_MODEL = os.getenv("NIM_MODEL", "meta/llama-3.3-70b-instruct")


def _get_llm():
    if LLM_PROVIDER == "nim" and NIM is not None and NIM_API_KEY:
        return NIM(api_key=NIM_API_KEY, model=NIM_MODEL)
    if ChatOpenAI is not None and OPENAI_API_KEY:
        return ChatOpenAI(
            model="gpt-4",
            temperature=0.7,
            api_key=OPENAI_API_KEY,
        )
    return None


def _call_llm(system_prompt: str, user_prompt: str) -> str:
    llm = _get_llm()
    if llm is None:
        return _fallback_response(user_prompt)

    try:
        if hasattr(llm, "invoke"):
            from langchain_core.messages import SystemMessage, HumanMessage
            result = llm.invoke([
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt),
            ])
            return result.content if hasattr(result, "content") else str(result)
        elif hasattr(llm, "generate"):
            return llm.generate(system_prompt, user_prompt)
        else:
            return str(llm(system_prompt + "\n\n" + user_prompt))
    except Exception as e:
        logger.error(f"LLM call failed: {e}")
        return _fallback_response(user_prompt)


def _fallback_response(user_prompt: str) -> str:
    """Generate a reasonable fallback when no LLM is available."""
    return json.dumps({
        "subject": "Following up on our conversation",
        "email_body": "I wanted to reach out regarding how we might help your team. "
                      "I'd love to schedule a brief call to discuss your current priorities.",
        "cta": "Schedule a 15-minute call",
        "confidence_score": 30,
    })


def _parse_json(text: str) -> Dict[str, Any]:
    try:
        text = text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text)
    except (json.JSONDecodeError, IndexError):
        return {"raw_response": text}


# ---------------------------------------------------------------------------
# State definition
# ---------------------------------------------------------------------------

class EmailWorkflowState(TypedDict, total=False):
    # Input
    lead_name: str
    company: str
    industry: str
    job_title: str
    company_size: str
    website: str
    lead_score: int
    pain_points: List[str]
    recent_activity: str
    personalization_level: int
    tone: str
    email_type: str
    # Intermediate
    lead_research: Dict[str, Any]
    generated_email: Dict[str, Any]
    subject_variants: List[Dict[str, Any]]
    quality_review: Dict[str, Any]
    # Output
    final_email: Dict[str, Any]
    error: str


# ---------------------------------------------------------------------------
# Graph nodes
# ---------------------------------------------------------------------------

def research_lead(state: EmailWorkflowState) -> Dict[str, Any]:
    """Node 1: Research the lead and generate intelligence."""
    user_prompt = LEAD_RESEARCH_USER.format(
        lead_name=state.get("lead_name", ""),
        company=state.get("company", ""),
        industry=state.get("industry", ""),
        job_title=state.get("job_title", ""),
        company_size=state.get("company_size", ""),
        website=state.get("website", ""),
        lead_score=state.get("lead_score", 0),
        recent_activity=state.get("recent_activity", ""),
    )
    result = _call_llm(LEAD_RESEARCH_SYSTEM, user_prompt)
    research = _parse_json(result)
    return {"lead_research": research}


def generate_email(state: EmailWorkflowState) -> Dict[str, Any]:
    """Node 2: Generate personalized email content."""
    level = state.get("personalization_level", 1)
    research = state.get("lead_research", {})
    pain_points = state.get("pain_points", research.get("pain_points", []))
    snippets = research.get("personalization_snippets", [])
    if isinstance(snippets, list):
        snippets_str = "; ".join(str(s) for s in snippets)
    else:
        snippets_str = str(snippets)

    user_prompt = get_email_prompt(level).format(
        lead_name=state.get("lead_name", ""),
        company=state.get("company", ""),
        industry=state.get("industry", ""),
        job_title=state.get("job_title", ""),
        company_context=research.get("opportunity_summary", ""),
        pain_points=", ".join(pain_points) if pain_points else "Not specified",
        personalization_snippets=snippets_str,
        outreach_angle=research.get("outreach_angle", ""),
        recent_activity=state.get("recent_activity", ""),
        tone=state.get("tone", "professional"),
        email_type=state.get("email_type", "introduction"),
    )
    result = _call_llm(EMAIL_GENERATION_SYSTEM, user_prompt)
    email_data = _parse_json(result)
    return {"generated_email": email_data}


def generate_subjects(state: EmailWorkflowState) -> Dict[str, Any]:
    """Node 3: Generate subject line variants."""
    email_data = state.get("generated_email", {})
    user_prompt = SUBJECT_GENERATION_USER.format(
        lead_name=state.get("lead_name", ""),
        company=state.get("company", ""),
        industry=state.get("industry", ""),
        email_topic=state.get("email_type", "introduction"),
        avg_open_rate="35",
    )
    result = _call_llm(SUBJECT_GENERATION_SYSTEM, user_prompt)
    variants = _parse_json(result)
    if isinstance(variants, dict) and "variant_text" in variants:
        variants = [variants]
    elif not isinstance(variants, list):
        variants = []
    return {"subject_variants": variants}


def quality_review(state: EmailWorkflowState) -> Dict[str, Any]:
    """Node 4: Review email quality before sending."""
    email_data = state.get("generated_email", {})
    subjects = state.get("subject_variants", [])
    selected_subject = email_data.get("subject", "")
    if subjects:
        best = max(subjects, key=lambda s: float(s.get("predicted_open_rate", 0)))
        selected_subject = best.get("variant_text", selected_subject)

    user_prompt = QUALITY_REVIEW_USER.format(
        subject=selected_subject,
        email_body=email_data.get("email_body", ""),
        cta=email_data.get("cta", ""),
        lead_name=state.get("lead_name", ""),
        company=state.get("company", ""),
        industry=state.get("industry", ""),
    )
    result = _call_llm(QUALITY_REVIEW_SYSTEM, user_prompt)
    review = _parse_json(result)

    final_email = {
        "subject": selected_subject,
        "email_body": email_data.get("email_body", ""),
        "cta": email_data.get("cta", ""),
        "confidence_score": email_data.get("confidence_score", 0),
        "quality_score": review.get("quality_score", 0),
        "spam_risk": review.get("spam_risk", "low"),
        "is_recommended": review.get("is_recommended", True),
        "quality_details": review.get("scores", {}),
        "improvement_suggestions": review.get("improvement_suggestions", []),
    }
    return {"quality_review": review, "final_email": final_email}


# ---------------------------------------------------------------------------
# Build the LangGraph workflow
# ---------------------------------------------------------------------------

def build_email_workflow() -> StateGraph:
    """Construct the multi-agent email generation graph."""
    graph = StateGraph(EmailWorkflowState)

    graph.add_node("research_lead", research_lead)
    graph.add_node("generate_email", generate_email)
    graph.add_node("generate_subjects", generate_subjects)
    graph.add_node("quality_review", quality_review)

    graph.set_entry_point("research_lead")
    graph.add_edge("research_lead", "generate_email")
    graph.add_edge("generate_email", "generate_subjects")
    graph.add_edge("generate_subjects", "quality_review")
    graph.add_edge("quality_review", END)

    return graph.compile()


def run_email_generation(input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Execute the full email generation pipeline."""
    start_time = time.time()
    try:
        workflow = build_email_workflow()
        result = workflow.invoke(input_data)
        latency_ms = int((time.time() - start_time) * 1000)
        result["latency_ms"] = latency_ms
        return result
    except Exception as e:
        logger.error(f"Email generation workflow failed: {e}")
        return {"error": str(e), "final_email": {}, "lead_research": {}}


def run_lead_research_only(input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Run only the lead research step."""
    state = EmailWorkflowState(**input_data)
    return research_lead(state)


def run_subject_generation_only(input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Run only subject line generation."""
    state = EmailWorkflowState(
        generated_email=input_data.get("generated_email", {}),
        **{k: v for k, v in input_data.items() if k != "generated_email"},
    )
    return generate_subjects(state)


def run_quality_review_only(input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Run only the quality review step."""
    state = EmailWorkflowState(
        generated_email=input_data.get("generated_email", {}),
        subject_variants=input_data.get("subject_variants", []),
        **{k: v for k, v in input_data.items()
           if k not in ("generated_email", "subject_variants")},
    )
    return quality_review(state)
