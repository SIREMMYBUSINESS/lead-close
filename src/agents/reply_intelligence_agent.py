"""
Reply Intelligence Agent
Classifies email reply intent and generates recommended actions.
"""

import json
import logging
from typing import Dict, Any, List

from .langgraph_email_workflow import _call_llm, _parse_json

logger = logging.getLogger(__name__)

REPLY_INTENT_SYSTEM = """You are an expert sales reply classifier. Analyze the email reply and classify its intent.

Possible intents:
- interested: Lead shows genuine interest in learning more
- not_interested: Lead explicitly declines
- book_demo: Lead requests or agrees to a demo/meeting
- pricing_request: Lead asks about pricing or plans
- referral: Lead refers someone else
- out_of_office: Automated away message
- objection: Lead raises a specific objection/concern
- competitor_mention: Lead mentions a competitor
- follow_up_request: Lead asks for more information or a follow-up
- other: Doesn't fit any category

Also determine sentiment (positive/neutral/negative/mixed) and extract key phrases.

Return valid JSON only, no markdown fences."""

REPLY_INTENT_USER = """Classify this email reply:

Lead: {lead_name} at {company}
Original subject: {original_subject}
Reply text: {reply_text}

Return JSON: {{"intent": "", "confidence": 0, "sentiment": "", "key_phrases": [], "recommended_action": "", "follow_up_template": "", "opportunity_score": 0, "crm_update": {}}}"""


FOLLOW_UP_RECOMMENDATIONS = {
    "interested": {
        "recommended_action": "Send personalized follow-up with relevant case study within 24 hours",
        "follow_up_template": "Thanks for your interest, {lead_name}. I'd love to share a case study showing how similar companies have achieved results. Would a 15-minute call this week work?",
        "opportunity_score": 80,
    },
    "book_demo": {
        "recommended_action": "Immediately send calendar invite with personalized agenda",
        "follow_up_template": "Great, {lead_name}! I'll send over a calendar invite. In the meantime, here's a brief overview of what we'll cover.",
        "opportunity_score": 95,
    },
    "pricing_request": {
        "recommended_action": "Send pricing info with ROI calculator within 2 hours",
        "follow_up_template": "Here's our pricing breakdown, {lead_name}. Based on your company size, I'd recommend the Growth plan. Want me to walk through the ROI calculation?",
        "opportunity_score": 85,
    },
    "not_interested": {
        "recommended_action": "Acknowledge and add to nurture sequence. Do not push.",
        "follow_up_template": "Understood, {lead_name}. I won't follow up actively, but I'll share occasional insights that might be relevant. Feel free to reach out anytime.",
        "opportunity_score": 15,
    },
    "objection": {
        "recommended_action": "Address objection directly with relevant data within 24 hours",
        "follow_up_template": "I appreciate the honest feedback, {lead_name}. Many of our clients initially had similar concerns. Here's how they addressed it...",
        "opportunity_score": 40,
    },
    "out_of_office": {
        "recommended_action": "Schedule re-send for return date. Add to follow-up queue.",
        "follow_up_template": "",
        "opportunity_score": 30,
    },
    "referral": {
        "recommended_action": "Reach out to referred contact within 4 hours with warm intro",
        "follow_up_template": "Thanks for the referral, {lead_name}. I'll reach out to {referral_name} with a brief introduction. I'll keep you in the loop.",
        "opportunity_score": 75,
    },
    "competitor_mention": {
        "recommended_action": "Send competitive differentiation within 24 hours",
        "follow_up_template": "Thanks for sharing that, {lead_name}. I think there are some key differences worth noting. Would it be helpful if I put together a brief comparison?",
        "opportunity_score": 50,
    },
    "follow_up_request": {
        "recommended_action": "Send requested information within 4 hours",
        "follow_up_template": "Happy to follow up with more details, {lead_name}. Here's what I've put together for you.",
        "opportunity_score": 70,
    },
    "other": {
        "recommended_action": "Review manually and determine appropriate next step",
        "follow_up_template": "Thanks for getting back to me, {lead_name}. I'd love to understand your needs better.",
        "opportunity_score": 30,
    },
}


def classify_reply(
    reply_text: str,
    lead_name: str = "",
    company: str = "",
    original_subject: str = "",
) -> Dict[str, Any]:
    """Classify a reply email's intent and generate recommended actions.

    Returns dict with intent, confidence, sentiment, key_phrases,
    recommended_action, follow_up_template, opportunity_score, crm_update.
    """
    user_prompt = REPLY_INTENT_USER.format(
        lead_name=lead_name,
        company=company,
        original_subject=original_subject,
        reply_text=reply_text[:2000],
    )

    result = _call_llm(REPLY_INTENT_SYSTEM, user_prompt)
    parsed = _parse_json(result)

    # Extract intent or fall back to heuristic
    intent = parsed.get("intent", "")
    if intent not in FOLLOW_UP_RECOMMENDATIONS:
        intent = _heuristic_intent(reply_text)

    # Get recommendation template
    recommendation = FOLLOW_UP_RECOMMENDATIONS.get(intent, FOLLOW_UP_RECOMMENDATIONS["other"])

    # Merge AI results with fallback recommendations
    return {
        "intent": intent,
        "confidence": parsed.get("confidence", 60),
        "sentiment": parsed.get("sentiment", "neutral"),
        "key_phrases": parsed.get("key_phrases", []),
        "recommended_action": parsed.get("recommended_action") or recommendation["recommended_action"],
        "follow_up_template": parsed.get("follow_up_template") or recommendation["follow_up_template"],
        "opportunity_score": parsed.get("opportunity_score") or recommendation["opportunity_score"],
        "crm_update": parsed.get("crm_update", {}),
    }


def _heuristic_intent(text: str) -> str:
    """Simple keyword-based intent classification as fallback."""
    text_lower = text.lower()

    patterns = [
        ("book_demo", ["demo", "meeting", "call", "schedule", "calendar", "book"]),
        ("pricing_request", ["pricing", "price", "cost", "plan", "budget", "quote"]),
        ("not_interested", ["not interested", "no interest", "remove", "unsubscribe", "stop"]),
        ("out_of_office", ["out of office", "ooo", "away", "on leave", "returning on", "auto-reply"]),
        ("objection", ["concern", "worried", "risk", "not sure", "hesitant", "downside"]),
        ("competitor_mention", ["competitor", "using ", "already use", "current provider", "vendor"]),
        ("referral", ["refer", "suggest you talk", "reach out to", "colleague", "connect you"]),
        ("interested", ["interested", "tell me more", "sounds good", "like to learn", "sounds interesting"]),
        ("follow_up_request", ["send me", "more info", "more details", "follow up", "learn more"]),
    ]

    for intent, keywords in patterns:
        for kw in keywords:
            if kw in text_lower:
                return intent

    return "other"
