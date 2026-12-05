"""
NVIDIA Riva Speech Intelligence Integration
Real-time speech transcription, sentiment analysis, and coaching
for live sales calls via Riva ASR + TTS + NLP microservices.
"""

import os
import json
import logging
import time
from typing import Dict, Any, List, Optional
from datetime import datetime

from .nim_microservices import nim_chat, nim_extract_entities

logger = logging.getLogger(__name__)

RIVA_API_URL = os.getenv("RIVA_API_URL", "")
RIVA_API_KEY = os.getenv("RIVA_API_KEY", "")


# ---------------------------------------------------------------------------
# Speech Transcription (ASR)
# ---------------------------------------------------------------------------

def transcribe_segment(
    audio_text: str,
    language: str = "en-US",
    speaker_label: str = "unknown",
) -> Dict[str, Any]:
    """Process a transcribed speech segment for sales intelligence.

    If Riva ASR is available, this receives the live transcript.
    If not, the transcript comes from the WebRTC client-side STT.

    Args:
        audio_text: Transcribed text from the speech segment
        language: Language code
        speaker_label: Speaker identifier (rep, customer)

    Returns:
        Dict with transcript, sentiment, entities, and coaching hints.
    """
    start = time.time()

    if not audio_text.strip():
        return {"transcript": "", "sentiment": "neutral", "entities": [], "coaching_hints": []}

    # Use NIM for sentiment + entity extraction on the transcript
    system_prompt = (
        "You are a real-time sales call intelligence system. "
        "Analyze this speech transcript segment and return: "
        "1. sentiment (positive/neutral/negative/mixed) "
        "2. key entities mentioned (companies, products, people) "
        "3. coaching hints for the sales rep "
        "4. objection signals if any "
        "5. buying signals if any "
        "Return JSON only."
    )

    user_prompt = (
        f"Speaker: {speaker_label}\n"
        f"Transcript: {audio_text[:500]}\n\n"
        f"Return JSON: {JSON_OUTPUT_SCHEMA}"
    )

    result = nim_chat(
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.3,
        max_tokens=512,
    )

    content = result.get("content", "{}")
    try:
        parsed = json.loads(content)
    except (json.JSONDecodeError, AttributeError):
        parsed = {
            "sentiment": "neutral",
            "entities": [],
            "coaching_hints": [],
            "objection_signals": [],
            "buying_signals": [],
        }

    latency_ms = int((time.time() - start) * 1000)

    return {
        "transcript": audio_text,
        "speaker": speaker_label,
        "timestamp": datetime.utcnow().isoformat(),
        "sentiment": parsed.get("sentiment", "neutral"),
        "entities": parsed.get("entities", []),
        "coaching_hints": parsed.get("coaching_hints", []),
        "objection_signals": parsed.get("objection_signals", []),
        "buying_signals": parsed.get("buying_signals", []),
        "provider": result.get("provider", "nim"),
        "latency_ms": latency_ms,
    }


JSON_OUTPUT_SCHEMA = (
    '{"sentiment": "positive|neutral|negative|mixed", '
    '"entities": [{"type": "company|product|person|technology", "text": ""}], '
    '"coaching_hints": ["hint1", "hint2"], '
    '"objection_signals": ["signal1"], '
    '"buying_signals": ["signal1"]}'
)


# ---------------------------------------------------------------------------
# Live Call Coaching
# ---------------------------------------------------------------------------

def generate_coaching_recommendation(
    conversation_transcript: List[Dict[str, str]],
    deal_context: Dict[str, Any] = None,
    coaching_mode: str = "visual",
) -> Dict[str, Any]:
    """Generate real-time coaching recommendation for an active call.

    Args:
        conversation_transcript: List of {"speaker": "", "text": ""} segments
        deal_context: Deal/lead context (company, value, stage, etc.)
        coaching_mode: "visual" (shown on screen), "whisper" (audio cue), "silent" (log only)

    Returns:
        Dict with recommendation, confidence, suggested_talk_track, urgency
    """
    start = time.time()
    deal_context = deal_context or {}

    # Build conversation summary (last 10 segments)
    recent = conversation_transcript[-10:]
    conv_text = "\n".join(
        f"{s.get('speaker', '?')}: {s.get('text', '')}" for s in recent
    )

    system_prompt = (
        "You are an expert sales coach providing real-time recommendations during a live call. "
        "Based on the conversation so far, provide: "
        "1. A specific, actionable recommendation for the rep RIGHT NOW "
        "2. Confidence in your recommendation "
        "3. A suggested talk track (what to say next) "
        "4. Urgency level (low/medium/high/critical) "
        "5. Whether the customer seems engaged, resistant, or neutral "
        "Return JSON only, no markdown."
    )

    context_str = ""
    if deal_context:
        context_str = (
            f"\nDeal context: Company={deal_context.get('company', '')}, "
            f"Stage={deal_context.get('stage', '')}, "
            f"Value=${deal_context.get('value', 0):,}"
        )

    user_prompt = (
        f"Recent conversation:\n{conv_text}\n"
        f"{context_str}\n\n"
        f"Return JSON: {COACHING_OUTPUT_SCHEMA}"
    )

    result = nim_chat(
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.4,
        max_tokens=512,
    )

    content = result.get("content", "{}")
    try:
        parsed = json.loads(content)
    except (json.JSONDecodeError, AttributeError):
        parsed = {
            "recommendation": "Continue the conversation naturally. Ask an open-ended question.",
            "confidence": 50,
            "suggested_talk_track": "Can you tell me more about your current process?",
            "urgency": "low",
            "customer_state": "neutral",
        }

    latency_ms = int((time.time() - start) * 1000)

    return {
        "recommendation": parsed.get("recommendation", ""),
        "confidence": parsed.get("confidence", 0),
        "suggested_talk_track": parsed.get("suggested_talk_track", ""),
        "urgency": parsed.get("urgency", "low"),
        "customer_state": parsed.get("customer_state", "neutral"),
        "coaching_mode": coaching_mode,
        "provider": result.get("provider", "nim"),
        "latency_ms": latency_ms,
    }


COACHING_OUTPUT_SCHEMA = (
    '{"recommendation": "specific actionable advice", '
    '"confidence": 0, '
    '"suggested_talk_track": "what to say next", '
    '"urgency": "low|medium|high|critical", '
    '"customer_state": "engaged|resistant|neutral"}'
)


# ---------------------------------------------------------------------------
# Post-Call Analysis
# ---------------------------------------------------------------------------

def analyze_completed_call(
    conversation_transcript: List[Dict[str, str]],
    call_duration_seconds: int = 0,
    deal_context: Dict[str, Any] = None,
) -> Dict[str, Any]:
    """Generate comprehensive post-call analysis.

    Returns sentiment timeline, key moments, objection analysis,
    buying signal summary, and improvement recommendations.
    """
    start = time.time()
    deal_context = deal_context or {}

    full_transcript = "\n".join(
        f"{s.get('speaker', '?')}: {s.get('text', '')}" for s in conversation_transcript
    )

    system_prompt = (
        "You are an expert sales call analyst. Analyze this completed call and provide: "
        "1. Overall call effectiveness score (0-100) "
        "2. Key moments (positive and negative) "
        "3. Objections raised and how they were handled "
        "4. Buying signals detected "
        "5. Rep performance metrics (rapport, discovery, value_prop, closing) "
        "6. Top 3 improvement recommendations "
        "Return JSON only, no markdown."
    )

    user_prompt = (
        f"Call transcript:\n{full_transcript[:3000]}\n\n"
        f"Duration: {call_duration_seconds // 60} minutes\n"
        f"Company: {deal_context.get('company', 'N/A')}\n\n"
        f"Return JSON: {POST_CALL_OUTPUT_SCHEMA}"
    )

    result = nim_chat(
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.3,
        max_tokens=1024,
    )

    content = result.get("content", "{}")
    try:
        parsed = json.loads(content)
    except (json.JSONDecodeError, AttributeError):
        parsed = {
            "effectiveness_score": 50,
            "key_moments": [],
            "objections": [],
            "buying_signals": [],
            "rep_performance": {"rapport": 50, "discovery": 50, "value_prop": 50, "closing": 50},
            "improvement_recommendations": ["Ask more open-ended questions", "Listen more actively", "Build more rapport before pitching"],
        }

    latency_ms = int((time.time() - start) * 1000)

    return {
        "effectiveness_score": parsed.get("effectiveness_score", 50),
        "key_moments": parsed.get("key_moments", []),
        "objections": parsed.get("objections", []),
        "buying_signals": parsed.get("buying_signals", []),
        "rep_performance": parsed.get("rep_performance", {}),
        "improvement_recommendations": parsed.get("improvement_recommendations", []),
        "provider": result.get("provider", "nim"),
        "latency_ms": latency_ms,
    }


POST_CALL_OUTPUT_SCHEMA = (
    '{"effectiveness_score": 0, '
    '"key_moments": [{"timestamp": "", "type": "positive|negative|neutral", "description": ""}], '
    '"objections": [{"objection": "", "response_quality": "good|okay|poor"}], '
    '"buying_signals": [{"signal": "", "strength": "strong|moderate|weak"}], '
    '"rep_performance": {"rapport": 0, "discovery": 0, "value_prop": 0, "closing": 0}, '
    '"improvement_recommendations": ["rec1", "rec2", "rec3"]}'
)
