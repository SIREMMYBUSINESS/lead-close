"""
Sprint 3 LangGraph Optimization Workflow
Multi-agent pipeline for autonomous optimization decisions.

Agents: Research -> Writer -> Subject -> Reply Intelligence ->
        Conversion Prediction -> A/B Evaluation -> Optimization -> Quality Review
"""

import os
import json
import time
import logging
from typing import TypedDict, Dict, Any, List, Optional

from langgraph.graph import StateGraph, END

from .langgraph_email_workflow import (
    research_lead, generate_email, generate_subjects, quality_review,
    _call_llm, _parse_json,
)
from .ab_testing_engine import evaluate_ab_test, generate_ab_variants, auto_promote_winner
from .send_time_optimizer import predict_send_time
from .reply_intelligence_agent import classify_reply
from .conversion_predictor import predict_conversion
from .ai_prompts import QUALITY_REVIEW_SYSTEM, QUALITY_REVIEW_USER

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# State definition (extends Sprint 2 state)
# ---------------------------------------------------------------------------

class OptimizationWorkflowState(TypedDict, total=False):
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
    # Sprint 3 inputs
    reply_text: str
    ab_test_variants: List[Dict[str, Any]]
    ab_test_metric: str
    min_sample_size: int
    confidence_threshold: float
    historical_opens: int
    historical_clicks: int
    historical_replies: int
    timezone: str
    historical_send_data: List[Dict[str, Any]]
    # Email features for conversion prediction
    email_open_rate: float
    email_click_rate: float
    website_visits: int
    content_downloads: int
    webinar_attendance: int
    pricing_page_views: int
    # Intermediate
    lead_research: Dict[str, Any]
    generated_email: Dict[str, Any]
    subject_variants: List[Dict[str, Any]]
    quality_review_result: Dict[str, Any]
    final_email: Dict[str, Any]
    # Sprint 3 intermediate
    reply_analysis: Dict[str, Any]
    conversion_prediction: Dict[str, Any]
    send_time_prediction: Dict[str, Any]
    ab_test_result: Dict[str, Any]
    optimization_decision: Dict[str, Any]
    # Output
    error: str


# ---------------------------------------------------------------------------
# Sprint 3 Graph nodes
# ---------------------------------------------------------------------------

def analyze_reply(state: OptimizationWorkflowState) -> Dict[str, Any]:
    """Classify reply intent and generate recommended action."""
    result = classify_reply(
        reply_text=state.get("reply_text", ""),
        lead_name=state.get("lead_name", ""),
        company=state.get("company", ""),
        original_subject=state.get("generated_email", {}).get("subject", ""),
    )
    return {"reply_analysis": result}


def predict_conversion_node(state: OptimizationWorkflowState) -> Dict[str, Any]:
    """Predict conversion probabilities for the lead."""
    result = predict_conversion(
        lead_score=state.get("lead_score", 0),
        email_open_rate=state.get("email_open_rate", 0),
        email_click_rate=state.get("email_click_rate", 0),
        email_reply_rate=state.get("email_reply_rate", 0),
        website_visits=state.get("website_visits", 0),
        content_downloads=state.get("content_downloads", 0),
        webinar_attendance=state.get("webinar_attendance", 0),
        pricing_page_views=state.get("pricing_page_views", 0),
        industry=state.get("industry", ""),
        company_size=state.get("company_size", ""),
    )
    return {"conversion_prediction": result}


def predict_send_time_node(state: OptimizationWorkflowState) -> Dict[str, Any]:
    """Predict optimal send time for the lead."""
    result = predict_send_time(
        industry=state.get("industry", ""),
        company_size=state.get("company_size", ""),
        timezone=state.get("timezone", "UTC"),
        historical_opens=state.get("historical_opens", 0),
        historical_clicks=state.get("historical_clicks", 0),
        historical_replies=state.get("historical_replies", 0),
        historical_data=state.get("historical_send_data"),
    )
    return {"send_time_prediction": result}


def evaluate_ab_test_node(state: OptimizationWorkflowState) -> Dict[str, Any]:
    """Evaluate an A/B test and determine winner."""
    result = evaluate_ab_test(
        variants=state.get("ab_test_variants", []),
        test_metric=state.get("ab_test_metric", "open_rate"),
        min_sample_size=state.get("min_sample_size", 100),
        confidence_threshold=state.get("confidence_threshold", 95.0),
    )
    return {"ab_test_result": result}


def make_optimization_decision(state: OptimizationWorkflowState) -> Dict[str, Any]:
    """Decide on autonomous optimization actions based on all analysis."""
    decisions = []

    # Reply-based decisions
    reply = state.get("reply_analysis", {})
    if reply:
        intent = reply.get("intent", "")
        if intent == "interested":
            decisions.append({
                "action": "send_follow_up",
                "reason": "Lead expressed interest",
                "template_type": "case_study",
                "delay_hours": 24,
            })
        elif intent == "book_demo":
            decisions.append({
                "action": "schedule_meeting",
                "reason": "Lead requested demo",
                "priority": "high",
            })
        elif intent == "out_of_office":
            decisions.append({
                "action": "schedule_resend",
                "reason": "Lead out of office",
                "delay_days": 7,
            })

    # Conversion-based decisions
    conversion = state.get("conversion_prediction", {})
    if conversion:
        priority = conversion.get("priority", "low")
        close_prob = conversion.get("close_probability", 0)
        if close_prob >= 20:
            decisions.append({
                "action": "prioritize_outreach",
                "reason": f"High close probability ({close_prob}%)",
                "priority": priority,
            })

    # Send-time decision
    send_time = state.get("send_time_prediction", {})
    if send_time:
        decisions.append({
            "action": "schedule_send",
            "best_time": send_time.get("best_send_time", "09:00"),
            "best_day": send_time.get("best_send_day", "tuesday"),
            "confidence": send_time.get("confidence", 50),
        })

    # A/B test decision
    ab_result = state.get("ab_test_result", {})
    if ab_result and ab_result.get("status") == "winner_determined":
        winner = ab_result.get("winner")
        decisions.append({
            "action": "promote_ab_winner",
            "winner": winner,
            "confidence": ab_result.get("confidence", 0),
            "reason": f"Variant {winner} won with statistical significance",
        })

    return {"optimization_decision": {"decisions": decisions, "timestamp": time.time()}}


# ---------------------------------------------------------------------------
# Conditional routing
# ---------------------------------------------------------------------------

def should_analyze_reply(state: OptimizationWorkflowState) -> str:
    """Route to reply analysis if reply text is provided."""
    if state.get("reply_text"):
        return "analyze_reply"
    return "predict_conversion"


def should_evaluate_ab(state: OptimizationWorkflowState) -> str:
    """Route to A/B evaluation if variants are provided."""
    if state.get("ab_test_variants"):
        return "evaluate_ab_test"
    return "predict_send_time"


# ---------------------------------------------------------------------------
# Build the optimization workflow
# ---------------------------------------------------------------------------

def build_optimization_workflow() -> StateGraph:
    """Construct the Sprint 3 optimization graph.

    Supports three entry points:
    1. Full pipeline (entry: research_lead)
    2. Reply analysis (entry: analyze_reply)
    3. A/B evaluation (entry: evaluate_ab_test)
    """
    graph = StateGraph(OptimizationWorkflowState)

    # Sprint 2 nodes (reused)
    graph.add_node("research_lead", research_lead)
    graph.add_node("generate_email", generate_email)
    graph.add_node("generate_subjects", generate_subjects)
    graph.add_node("quality_review", quality_review)

    # Sprint 3 nodes
    graph.add_node("analyze_reply", analyze_reply)
    graph.add_node("predict_conversion", predict_conversion_node)
    graph.add_node("predict_send_time", predict_send_time_node)
    graph.add_node("evaluate_ab_test", evaluate_ab_test_node)
    graph.add_node("make_optimization_decision", make_optimization_decision)

    # Full pipeline flow
    graph.set_entry_point("research_lead")
    graph.add_edge("research_lead", "generate_email")
    graph.add_edge("generate_email", "generate_subjects")
    graph.add_edge("generate_subjects", "quality_review")

    # After quality review, route based on context
    graph.add_conditional_edges(
        "quality_review",
        should_analyze_reply,
        {
            "analyze_reply": "analyze_reply",
            "predict_conversion": "predict_conversion",
        },
    )

    # Reply analysis -> conversion prediction
    graph.add_edge("analyze_reply", "predict_conversion")

    # Conversion -> conditional: A/B test or send time
    graph.add_conditional_edges(
        "predict_conversion",
        should_evaluate_ab,
        {
            "evaluate_ab_test": "evaluate_ab_test",
            "predict_send_time": "predict_send_time",
        },
    )

    # A/B test -> send time -> optimization decision
    graph.add_edge("evaluate_ab_test", "predict_send_time")
    graph.add_edge("predict_send_time", "make_optimization_decision")
    graph.add_edge("make_optimization_decision", END)

    return graph.compile()


# ---------------------------------------------------------------------------
# Convenience runners for individual operations
# ---------------------------------------------------------------------------

def run_reply_analysis(input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Run only the reply intelligence analysis."""
    state = OptimizationWorkflowState(**input_data)
    return analyze_reply(state)


def run_conversion_prediction(input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Run only the conversion prediction."""
    state = OptimizationWorkflowState(**input_data)
    return predict_conversion_node(state)


def run_send_time_prediction(input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Run only the send-time optimization."""
    state = OptimizationWorkflowState(**input_data)
    return predict_send_time_node(state)


def run_ab_evaluation(input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Run only the A/B test evaluation."""
    state = OptimizationWorkflowState(**input_data)
    return evaluate_ab_test_node(state)


def run_full_optimization(input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Execute the full optimization pipeline."""
    start_time = time.time()
    try:
        workflow = build_optimization_workflow()
        result = workflow.invoke(input_data)
        latency_ms = int((time.time() - start_time) * 1000)
        result["latency_ms"] = latency_ms
        return result
    except Exception as e:
        logger.error(f"Optimization workflow failed: {e}")
        return {"error": str(e)}
