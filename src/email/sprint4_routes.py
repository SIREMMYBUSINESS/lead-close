"""
Sprint 4 FastAPI Routes: NVIDIA NIM, Riva Speech Intelligence, CRM Sync, Live Coaching
"""

import os
import json
import logging
import time
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..database import get_db
from ..main import get_current_user
from ..agents.riva_speech_intelligence import (
    transcribe_segment,
    generate_coaching_recommendation,
    analyze_completed_call,
)
from ..agents.crm_sync_engine import (
    sync_lead_to_crm,
    sync_crm_to_leadclose,
    sync_activity_to_crm,
    bulk_sync_leads,
    detect_sync_conflicts,
)
from ..agents.nim_microservices import nim_chat, nim_embed, nim_extract_entities, NIM_MODELS

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai/sprint4", tags=["sprint4"])


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class TranscribeRequest(BaseModel):
    audio_text: str = Field(..., min_length=1)
    language: str = Field(default="en-US")
    speaker_label: str = Field(default="unknown")
    session_id: str = Field(default="")

class CoachingRequest(BaseModel):
    conversation_transcript: List[Dict[str, str]] = Field(...)
    deal_context: Dict[str, Any] = Field(default_factory=dict)
    coaching_mode: str = Field(default="visual")
    session_id: str = Field(default="")

class PostCallAnalysisRequest(BaseModel):
    conversation_transcript: List[Dict[str, str]] = Field(...)
    call_duration_seconds: int = Field(default=0)
    deal_context: Dict[str, Any] = Field(default_factory=dict)
    session_id: str = Field(default="")

class CRMSyncRequest(BaseModel):
    lead_data: Dict[str, Any] = Field(...)
    crm_type: str = Field(default="salesforce")
    operation: str = Field(default="upsert")

class CRMReverseSyncRequest(BaseModel):
    crm_data: Dict[str, Any] = Field(...)
    crm_type: str = Field(default="salesforce")

class CRMActivitySyncRequest(BaseModel):
    activity_type: str = Field(...)
    activity_data: Dict[str, Any] = Field(...)
    crm_type: str = Field(default="salesforce")
    crm_lead_id: str = Field(default="")

class BulkCRMSyncRequest(BaseModel):
    leads: List[Dict[str, Any]] = Field(...)
    crm_type: str = Field(default="salesforce")

class NIMChatRequest(BaseModel):
    messages: List[Dict[str, str]] = Field(...)
    model: str = Field(default="")
    temperature: float = Field(default=0.7, ge=0, le=2)
    max_tokens: int = Field(default=1024, ge=1, le=4096)

class NIMEmbedRequest(BaseModel):
    text: str = Field(..., min_length=1)

class NIMEntityRequest(BaseModel):
    text: str = Field(..., min_length=1)
    entity_types: List[str] = Field(default_factory=list)

class CallSessionCreateRequest(BaseModel):
    lead_name: str = Field(default="")
    company: str = Field(default="")
    coaching_mode: str = Field(default="visual")


# ---------------------------------------------------------------------------
# Helper: log operations
# ---------------------------------------------------------------------------

def _log(db: Session, user_id: str, operation: str, input_s: str, output_s: str, latency: int, success: bool = True):
    try:
        db.execute(text("""INSERT INTO ai_generation_logs (user_id, operation, model, input_summary, output_summary, latency_ms, success)
            VALUES (:uid, :op, 'sprint4', :inp, :out, :lat, :ok)"""),
            {"uid": user_id, "op": operation, "inp": input_s[:500], "out": output_s[:500], "lat": latency, "ok": success})
        db.commit()
    except Exception as e:
        logger.error(f"Log write failed: {e}")


# ---------------------------------------------------------------------------
# Speech Intelligence Routes
# ---------------------------------------------------------------------------

@router.post("/transcribe")
async def transcribe(
    req: TranscribeRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Analyze a speech transcript segment in real-time."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = transcribe_segment(req.audio_text, req.language, req.speaker_label)
        latency_ms = int((time.time() - start) * 1000)

        # Persist transcript
        db.execute(text("""
            INSERT INTO call_transcripts (user_id, session_id, speaker, transcript,
                sentiment, entities, coaching_hints, objection_signals, buying_signals,
                segment_index, latency_ms, provider)
            VALUES (:uid, :sid, :speaker, :transcript,
                :sent, :ent, :hints, :obj, :buy,
                0, :lat, :prov)
        """), {
            "uid": user_id, "sid": req.session_id or None,
            "speaker": req.speaker_label, "transcript": req.audio_text[:2000],
            "sent": result.get("sentiment", "neutral"),
            "ent": json.dumps(result.get("entities", [])),
            "hints": result.get("coaching_hints", []),
            "obj": result.get("objection_signals", []),
            "buy": result.get("buying_signals", []),
            "lat": result.get("latency_ms", 0),
            "prov": result.get("provider", "nim"),
        })
        db.commit()

        _log(db, user_id, "transcribe", f"{req.speaker_label}: {req.audio_text[:50]}",
             result.get("sentiment", ""), latency_ms)

        return result

    except Exception as e:
        logger.error(f"Transcription failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/coaching")
async def coaching(
    req: CoachingRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate real-time coaching recommendation for an active call."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = generate_coaching_recommendation(
            req.conversation_transcript, req.deal_context, req.coaching_mode
        )
        latency_ms = int((time.time() - start) * 1000)

        # Persist coaching event
        db.execute(text("""
            INSERT INTO call_coaching_events (user_id, session_id, recommendation,
                confidence, suggested_talk_track, urgency, customer_state, coaching_mode,
                provider, latency_ms)
            VALUES (:uid, :sid, :rec,
                :conf, :talk, :urg, :cstate, :mode,
                :prov, :lat)
        """), {
            "uid": user_id, "sid": req.session_id or None,
            "rec": result.get("recommendation", ""),
            "conf": result.get("confidence", 0),
            "talk": result.get("suggested_talk_track", ""),
            "urg": result.get("urgency", "low"),
            "cstate": result.get("customer_state", "neutral"),
            "mode": req.coaching_mode,
            "prov": result.get("provider", "nim"),
            "lat": result.get("latency_ms", 0),
        })
        db.commit()

        _log(db, user_id, "coaching", f"mode={req.coaching_mode}",
             result.get("recommendation", "")[:100], latency_ms)

        return result

    except Exception as e:
        logger.error(f"Coaching generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/post-call-analysis")
async def post_call_analysis(
    req: PostCallAnalysisRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate comprehensive post-call analysis."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = analyze_completed_call(
            req.conversation_transcript, req.call_duration_seconds, req.deal_context
        )
        latency_ms = int((time.time() - start) * 1000)

        # Update or create call session with analysis results
        db.execute(text("""
            INSERT INTO call_sessions (user_id, lead_name, company, status, duration_seconds,
                effectiveness_score, rep_performance, key_moments, objections, buying_signals,
                improvement_recommendations, nim_models_used, total_nim_latency_ms, ended_at)
            VALUES (:uid, :lname, :comp, 'completed', :dur,
                :escore, :perf, :km, :obj, :buy,
                :recs, :models, :tlat, now())
            RETURNING id
        """), {
            "uid": user_id,
            "lname": req.deal_context.get("company", ""),
            "comp": req.deal_context.get("company", ""),
            "dur": req.call_duration_seconds,
            "escore": result.get("effectiveness_score", 0),
            "perf": json.dumps(result.get("rep_performance", {})),
            "km": json.dumps(result.get("key_moments", [])),
            "obj": json.dumps(result.get("objections", [])),
            "buy": json.dumps(result.get("buying_signals", [])),
            "recs": result.get("improvement_recommendations", []),
            "models": ["llama-3.3-70b"],
            "tlat": result.get("latency_ms", 0),
        })
        db.commit()

        _log(db, user_id, "post_call_analysis", f"{req.call_duration_seconds}s call",
             f"score={result.get('effectiveness_score', 0)}", latency_ms)

        return result

    except Exception as e:
        logger.error(f"Post-call analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------------------
# CRM Sync Routes
# ---------------------------------------------------------------------------

@router.post("/crm/sync-lead")
async def crm_sync_lead(
    req: CRMSyncRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Sync a lead from LeadCloseAI to CRM."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = sync_lead_to_crm(req.lead_data, req.crm_type, req.operation)
        latency_ms = int((time.time() - start) * 1000)

        db.execute(text("""
            INSERT INTO crm_sync_log (user_id, crm_type, direction, object_type, operation,
                crm_id, fields_synced, fields_count, status, latency_ms)
            VALUES (:uid, :ctype, 'outbound', 'lead', :op,
                :cid, :fields, :fcount, :status, :lat)
        """), {
            "uid": user_id, "ctype": req.crm_type, "op": req.operation,
            "cid": result.get("crm_id", ""),
            "fields": json.dumps(result.get("mapped_data", {})),
            "fcount": result.get("fields_synced", 0),
            "status": result.get("status", "success"),
            "lat": latency_ms,
        })
        db.commit()

        _log(db, user_id, "crm_sync_lead", f"{req.crm_type}/{req.operation}",
             f"fields={result.get('fields_synced', 0)}", latency_ms)

        return result

    except Exception as e:
        logger.error(f"CRM sync failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/crm/sync-from-crm")
async def crm_reverse_sync(
    req: CRMReverseSyncRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Sync data from CRM back to LeadCloseAI."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = sync_crm_to_leadclose(req.crm_data, req.crm_type)
        latency_ms = int((time.time() - start) * 1000)

        db.execute(text("""
            INSERT INTO crm_sync_log (user_id, crm_type, direction, object_type, operation,
                fields_synced, fields_count, status, latency_ms)
            VALUES (:uid, :ctype, 'inbound', 'lead', 'update',
                :fields, :fcount, 'success', :lat)
        """), {
            "uid": user_id, "ctype": req.crm_type,
            "fields": json.dumps(result.get("mapped_fields", {})),
            "fcount": result.get("fields_count", 0),
            "lat": latency_ms,
        })
        db.commit()

        return result

    except Exception as e:
        logger.error(f"CRM reverse sync failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/crm/sync-activity")
async def crm_sync_activity(
    req: CRMActivitySyncRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Sync an activity (email, call, meeting) to CRM."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = sync_activity_to_crm(req.activity_type, req.activity_data, req.crm_type, req.crm_lead_id)
        latency_ms = int((time.time() - start) * 1000)

        db.execute(text("""
            INSERT INTO crm_sync_log (user_id, crm_type, direction, object_type, operation,
                crm_id, fields_count, status, latency_ms)
            VALUES (:uid, :ctype, 'outbound', 'activity', 'create',
                :cid, :fcount, :status, :lat)
        """), {
            "uid": user_id, "ctype": req.crm_type,
            "cid": result.get("crm_id", ""),
            "fcount": result.get("fields_synced", 0),
            "status": result.get("status", "success"),
            "lat": latency_ms,
        })
        db.commit()

        return result

    except Exception as e:
        logger.error(f"CRM activity sync failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/crm/bulk-sync")
async def crm_bulk_sync(
    req: BulkCRMSyncRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Bulk sync multiple leads to CRM."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = bulk_sync_leads(req.leads, req.crm_type)
        latency_ms = int((time.time() - start) * 1000)

        _log(db, user_id, "crm_bulk_sync", f"{req.crm_type}: {len(req.leads)} leads",
             f"succeeded={result.get('succeeded', 0)}", latency_ms)

        return result

    except Exception as e:
        logger.error(f"Bulk CRM sync failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------------------
# NIM Direct Access Routes
# ---------------------------------------------------------------------------

@router.post("/nim/chat")
async def nim_chat_endpoint(
    req: NIMChatRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Direct NVIDIA NIM chat completion."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = nim_chat(req.messages, model=req.model, temperature=req.temperature, max_tokens=req.max_tokens)
        latency_ms = int((time.time() - start) * 1000)

        # Log NIM usage
        db.execute(text("""
            INSERT INTO nvidia_nim_requests (user_id, model, operation, input_tokens,
                output_tokens, total_tokens, latency_ms, provider, success)
            VALUES (:uid, :model, 'chat_completion', :itin,
                :outin, :total, :lat, :prov, true)
        """), {
            "uid": user_id, "model": result.get("model", ""),
            "itin": result.get("usage", {}).get("prompt_tokens", 0),
            "outin": result.get("usage", {}).get("completion_tokens", 0),
            "total": result.get("usage", {}).get("total_tokens", 0),
            "lat": result.get("latency_ms", 0),
            "prov": result.get("provider", "nim"),
        })
        db.commit()

        return result

    except Exception as e:
        logger.error(f"NIM chat failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/nim/embed")
async def nim_embed_endpoint(
    req: NIMEmbedRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate embeddings using NVIDIA NIM Retriever."""
    user_id = user.get("sub", "")

    try:
        result = nim_embed(req.text)

        db.execute(text("""
            INSERT INTO nvidia_nim_requests (user_id, model, operation, provider, success)
            VALUES (:uid, :model, 'embedding', :prov, true)
        """), {
            "uid": user_id, "model": result.get("model", ""),
            "prov": result.get("provider", "nim"),
        })
        db.commit()

        return result

    except Exception as e:
        logger.error(f"NIM embedding failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/nim/entities")
async def nim_entities_endpoint(
    req: NIMEntityRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Extract named entities using NVIDIA NIM."""
    user_id = user.get("sub", "")

    try:
        result = nim_extract_entities(req.text, req.entity_types)

        db.execute(text("""
            INSERT INTO nvidia_nim_requests (user_id, model, operation, provider, success)
            VALUES (:uid, :model, 'entity_extraction', :prov, true)
        """), {
            "uid": user_id, "model": result.get("model", ""),
            "prov": result.get("provider", "nim"),
        })
        db.commit()

        return result

    except Exception as e:
        logger.error(f"NIM entity extraction failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------------------
# Call Session Management
# ---------------------------------------------------------------------------

@router.post("/call-sessions")
async def create_call_session(
    req: CallSessionCreateRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Start a new call session."""
    user_id = user.get("sub", "")

    try:
        result = db.execute(text("""
            INSERT INTO call_sessions (user_id, lead_name, company, status, coaching_mode)
            VALUES (:uid, :lname, :comp, 'active', :mode)
            RETURNING id
        """), {
            "uid": user_id, "lname": req.lead_name,
            "comp": req.company, "mode": req.coaching_mode,
        })
        session_id = result.scalar()
        db.commit()

        return {"session_id": str(session_id), "status": "active"}

    except Exception as e:
        logger.error(f"Session creation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/call-sessions")
async def get_call_sessions(
    limit: int = 20,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get recent call sessions."""
    user_id = user.get("sub", "")

    result = db.execute(text("""
        SELECT id, lead_name, company, status, coaching_mode, duration_seconds,
               effectiveness_score, started_at, ended_at
        FROM call_sessions
        WHERE user_id = :uid
        ORDER BY started_at DESC
        LIMIT :lim
    """), {"uid": user_id, "lim": limit}).fetchall()

    return [
        {
            "id": str(r[0]), "lead_name": r[1], "company": r[2],
            "status": r[3], "coaching_mode": r[4], "duration_seconds": r[5],
            "effectiveness_score": r[6], "started_at": str(r[7]), "ended_at": str(r[8]) if r[8] else None,
        }
        for r in result
    ]


@router.get("/nim/usage")
async def get_nim_usage(
    limit: int = 50,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get NVIDIA NIM API usage analytics."""
    user_id = user.get("sub", "")

    # Usage summary
    summary = db.execute(text("""
        SELECT model, operation, provider,
               COUNT(*) as total_requests,
               SUM(total_tokens) as total_tokens,
               AVG(latency_ms) as avg_latency,
               SUM(CASE WHEN success THEN 1 ELSE 0 END) as success_count
        FROM nvidia_nim_requests
        WHERE user_id = :uid
        GROUP BY model, operation, provider
        ORDER BY total_requests DESC
    """), {"uid": user_id}).fetchall()

    return [
        {
            "model": r[0], "operation": r[1], "provider": r[2],
            "total_requests": r[3], "total_tokens": r[4],
            "avg_latency": round(float(r[5] or 0), 1), "success_rate": round(r[6] / max(r[3], 1) * 100, 1),
        }
        for r in summary
    ]


@router.get("/crm/sync-log")
async def get_crm_sync_log(
    limit: int = 20,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get recent CRM sync operations."""
    user_id = user.get("sub", "")

    result = db.execute(text("""
        SELECT id, crm_type, direction, object_type, operation, crm_id,
               fields_count, status, latency_ms, created_at
        FROM crm_sync_log
        WHERE user_id = :uid
        ORDER BY created_at DESC
        LIMIT :lim
    """), {"uid": user_id, "lim": limit}).fetchall()

    return [
        {
            "id": str(r[0]), "crm_type": r[1], "direction": r[2],
            "object_type": r[3], "operation": r[4], "crm_id": r[5],
            "fields_count": r[6], "status": r[7], "latency_ms": r[8],
            "created_at": str(r[9]),
        }
        for r in result
    ]
