"""
AI Follow-Up Sequence Generator
Generates multi-step follow-up email sequences with context memory.
"""

import json
import logging
from typing import Dict, Any, List

from .ai_prompts import FOLLOWUP_SYSTEM, FOLLOWUP_USER
from .langgraph_email_workflow import _call_llm, _parse_json

logger = logging.getLogger(__name__)

STEP_TYPES = ["introduction", "value_reinforcement", "case_study", "final_follow_up"]
DEFAULT_DELAYS = [0, 3, 4, 3]


def generate_followup_sequence(
    lead_name: str,
    company: str,
    industry: str,
    pain_points: List[str],
    outreach_angle: str,
    tone: str = "professional",
    total_steps: int = 4,
) -> Dict[str, Any]:
    """Generate a complete follow-up email sequence."""
    user_prompt = FOLLOWUP_USER.format(
        total_steps=total_steps,
        lead_name=lead_name,
        company=company,
        industry=industry,
        pain_points=", ".join(pain_points) if pain_points else "Not specified",
        outreach_angle=outreach_angle,
        tone=tone,
    )

    result = _call_llm(FOLLOWUP_SYSTEM, user_prompt)
    parsed = _parse_json(result)

    sequence = parsed.get("steps", [])
    if not sequence:
        sequence = _generate_fallback_sequence(lead_name, company, tone, total_steps)

    for i, step in enumerate(sequence):
        step.setdefault("step_number", i + 1)
        step.setdefault("email_type", STEP_TYPES[i] if i < len(STEP_TYPES) else "follow_up")
        step.setdefault("delay_days", DEFAULT_DELAYS[i] if i < len(DEFAULT_DELAYS) else 3)

    return {
        "sequence_name": parsed.get("sequence_name", f"Follow-up: {company}"),
        "steps": sequence,
    }


def _generate_fallback_sequence(
    lead_name: str, company: str, tone: str, total_steps: int
) -> List[Dict[str, Any]]:
    """Fallback sequence when LLM is unavailable."""
    templates = [
        {
            "step_number": 1,
            "email_type": "introduction",
            "subject": f"Quick question about {company}'s growth",
            "email_body": f"Hi {lead_name},\n\nI wanted to reach out regarding "
                          f"how we might help {company} accelerate your outreach efforts. "
                          f"I'd love to share some insights.",
            "cta": "Schedule a brief call",
            "delay_days": 0,
        },
        {
            "step_number": 2,
            "email_type": "value_reinforcement",
            "subject": f"Following up - value for {company}",
            "email_body": f"Hi {lead_name},\n\nI wanted to follow up on my earlier note. "
                          f"Companies like {company} often see 40% improvement in lead "
                          f"conversion with our approach.",
            "cta": "See how it works",
            "delay_days": 3,
        },
        {
            "step_number": 3,
            "email_type": "case_study",
            "subject": f"How similar companies scaled with us",
            "email_body": f"Hi {lead_name},\n\nI thought you might find this case study "
                          f"relevant. A company in your space reduced prospecting time "
                          f"by 65% using our platform.",
            "cta": "Read the case study",
            "delay_days": 4,
        },
        {
            "step_number": 4,
            "email_type": "final_follow_up",
            "subject": f"Last note - {company} opportunity",
            "email_body": f"Hi {lead_name},\n\nThis will be my last note for now. "
                          f"If improving your team's outreach efficiency becomes a "
                          f"priority, I'd be happy to help.",
            "cta": "Let's connect when ready",
            "delay_days": 3,
        },
    ]
    return templates[:total_steps]


def enrich_sequence_with_context(
    sequence: Dict[str, Any],
    previous_email_subject: str = "",
    previous_email_body: str = "",
    reply_received: bool = False,
) -> Dict[str, Any]:
    """Add context from previous emails to the sequence."""
    if reply_received:
        sequence["reply_detected"] = True
        return sequence

    context = {
        "previous_email_subject": previous_email_subject,
        "previous_email_body": previous_email_body[:200],
    }

    existing = sequence.get("context_memory", {})
    if isinstance(existing, dict):
        existing.update(context)
        sequence["context_memory"] = existing

    return sequence
