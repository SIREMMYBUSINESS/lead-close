"""
Sprint 6: Autonomous Agent Orchestration Routes
FastAPI endpoints for master orchestration, agent monitoring, and scheduling.
"""

import os
import json
import logging
import asyncio
from datetime import datetime
from typing import Dict, Any, List, Optional
from concurrent.futures import ThreadPoolExecutor

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import text

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/agents", tags=["Sprint 6 - Agent Orchestration"])

# Thread pool for blocking operations
_executor = ThreadPoolExecutor(max_workers=4)


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class NewLeadPipelineRequest(BaseModel):
    lead_id: str
    lead_name: str
    email: str
    company: str
    industry: Optional[str] = ""
    job_title: Optional[str] = ""
    company_size: Optional[str] = ""
    website: Optional[str] = ""
    phone: Optional[str] = ""
    source: Optional[str] = "manual"
    crm_type: Optional[str] = ""
    priority: Optional[str] = "normal"


class ReplyPipelineRequest(BaseModel):
    lead_id: str
    lead_name: str
    email: str
    company: str
    reply_text: str
    original_subject: Optional[str] = ""
    crm_type: Optional[str] = ""


class CallAnalysisRequest(BaseModel):
    lead_id: str
    lead_name: str
    company: str
    transcript: List[Dict[str, str]]
    duration_seconds: Optional[int] = 0
    crm_type: Optional[str] = ""
    crm_lead_id: Optional[str] = ""
    deal_context: Optional[Dict[str, Any]] = None


class OptimizationCycleRequest(BaseModel):
    lead_ids: List[str] = Field(default_factory=list)
    ab_test_variants: Optional[List[Dict[str, Any]]] = None
    user_id: Optional[str] = ""


class AgentRunResponse(BaseModel):
    run_id: str
    pipeline_type: str
    status: str
    started_at: str
    completed_at: Optional[str] = None
    total_duration_ms: Optional[int] = None
    agent_count: int
    final_output: Optional[Dict[str, Any]] = None
    error: Optional[str] = None


# ---------------------------------------------------------------------------
# Database helper
# ---------------------------------------------------------------------------

def _get_user_id(user: dict) -> str:
    return user.get("sub", user.get("user_id", "dev-user"))


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.post("/pipeline/new-lead", response_model=AgentRunResponse)
async def run_new_lead_pipeline(
    request: NewLeadPipelineRequest,
    user: dict = Depends(lambda: {"sub": "dev-user"}),
    db: Session = Depends(lambda: None),
):
    """
    Execute the new lead pipeline:
    Enrich -> Score -> Email Draft -> CRM Sync

    All agents run asynchronously; returns immediately with run_id.
    """
    from ..agents.autonomous_orchestrator import get_orchestrator

    orchestrator = get_orchestrator()

    lead_data = {
        "lead_id": request.lead_id,
        "lead_name": request.lead_name,
        "name": request.lead_name,
        "email": request.email,
        "company": request.company,
        "industry": request.industry,
        "job_title": request.job_title,
        "company_size": request.company_size,
        "website": request.website,
        "phone": request.phone,
        "source": request.source,
        "crm_type": request.crm_type,
        "user_id": _get_user_id(user),
    }

    # Run pipeline asynchronously
    run = await orchestrator.run_new_lead_pipeline(lead_data, request.priority)

    return AgentRunResponse(
        run_id=run.run_id,
        pipeline_type=run.pipeline_type,
        status=run.status,
        started_at=run.started_at,
        completed_at=run.completed_at,
        total_duration_ms=run.total_duration_ms,
        agent_count=len(run.agent_executions),
        final_output=run.final_output,
        error=run.error,
    )


@router.post("/pipeline/reply", response_model=AgentRunResponse)
async def run_reply_pipeline(
    request: ReplyPipelineRequest,
    user: dict = Depends(lambda: {"sub": "dev-user"}),
    db: Session = Depends(lambda: None),
):
    """
    Process a reply from a lead:
    Classify Intent -> Predict Conversion -> Determine Action

    Returns recommended follow-up action.
    """
    from ..agents.autonomous_orchestrator import get_orchestrator

    orchestrator = get_orchestrator()

    lead_data = {
        "lead_id": request.lead_id,
        "lead_name": request.lead_name,
        "email": request.email,
        "company": request.company,
        "original_subject": request.original_subject,
        "crm_type": request.crm_type,
        "user_id": _get_user_id(user),
    }

    run = await orchestrator.run_reply_pipeline(lead_data, request.reply_text)

    return AgentRunResponse(
        run_id=run.run_id,
        pipeline_type=run.pipeline_type,
        status=run.status,
        started_at=run.started_at,
        completed_at=run.completed_at,
        total_duration_ms=run.total_duration_ms,
        agent_count=len(run.agent_executions),
        final_output=run.final_output,
        error=run.error,
    )


@router.post("/pipeline/call-analysis", response_model=AgentRunResponse)
async def run_call_analysis_pipeline(
    request: CallAnalysisRequest,
    user: dict = Depends(lambda: {"sub": "dev-user"}),
    db: Session = Depends(lambda: None),
):
    """
    Analyze a completed call:
    Transcribe (if needed) -> Analyze Sentiment -> Coaching Recs -> CRM Log

    Returns call effectiveness score and improvement recommendations.
    """
    from ..agents.autonomous_orchestrator import get_orchestrator

    orchestrator = get_orchestrator()

    call_data = {
        "lead_id": request.lead_id,
        "lead_name": request.lead_name,
        "company": request.company,
        "transcript": request.transcript,
        "duration_seconds": request.duration_seconds,
        "crm_type": request.crm_type,
        "crm_lead_id": request.crm_lead_id,
        "deal_context": request.deal_context,
        "user_id": _get_user_id(user),
    }

    run = await orchestrator.run_call_analysis_pipeline(call_data, request.transcript)

    return AgentRunResponse(
        run_id=run.run_id,
        pipeline_type=run.pipeline_type,
        status=run.status,
        started_at=run.started_at,
        completed_at=run.completed_at,
        total_duration_ms=run.total_duration_ms,
        agent_count=len(run.agent_executions),
        final_output=run.final_output,
        error=run.error,
    )


@router.post("/pipeline/optimization-cycle", response_model=AgentRunResponse)
async def run_optimization_cycle(
    request: OptimizationCycleRequest,
    user: dict = Depends(lambda: {"sub": "dev-user"}),
    db: Session = Depends(lambda: None),
):
    """
    Run periodic optimization cycle across multiple leads:
    For each lead: Conversion Prediction -> Send Time Optimization -> Score Update
    Then: A/B Test Evaluation (if variants provided)

    Optimizes outreach timing and prioritization.
    """
    from ..agents.autonomous_orchestrator import get_orchestrator

    orchestrator = get_orchestrator()

    # Fetch lead data from database if IDs provided
    leads_data = []
    if db and request.lead_ids:
        try:
            result = db.execute(
                text("""
                    SELECT id, lead_name, email, company, industry, company_size,
                           score, engagement, last_activity
                    FROM leads
                    WHERE id = ANY(:ids) AND user_id = :uid
                """),
                {"ids": request.lead_ids, "uid": _get_user_id(user)},
            )
            for row in result:
                leads_data.append({
                    "lead_id": str(row[0]),
                    "lead_name": row[1] or "",
                    "email": row[2] or "",
                    "company": row[3] or "",
                    "industry": row[4] or "",
                    "company_size": row[5] or "",
                    "lead_score": row[6] or 50,
                    "engagement": row[7] or 0,
                    "last_activity": row[8] or "",
                })
        except Exception as e:
            logger.error(f"Failed to fetch leads: {e}")

    if not leads_data:
        # Use placeholder if no leads found
        leads_data = [{"lead_id": lid, "lead_score": 50} for lid in request.lead_ids[:5]]

    run = await orchestrator.run_optimization_cycle(
        leads=leads_data,
        ab_test_variants=request.ab_test_variants,
    )

    return AgentRunResponse(
        run_id=run.run_id,
        pipeline_type=run.pipeline_type,
        status=run.status,
        started_at=run.started_at,
        completed_at=run.completed_at,
        total_duration_ms=run.total_duration_ms,
        agent_count=len(run.agent_executions),
        final_output=run.final_output,
        error=run.error,
    )


@router.get("/runs/active")
async def get_active_runs(
    user: dict = Depends(lambda: {"sub": "dev-user"}),
):
    """Get all currently running agent executions."""
    from ..agents.autonomous_orchestrator import get_orchestrator

    orchestrator = get_orchestrator()
    return {"active_runs": orchestrator.get_active_runs()}


@router.get("/runs/history")
async def get_run_history(
    limit: int = 20,
    offset: int = 0,
    user: dict = Depends(lambda: {"sub": "dev-user"}),
    db: Session = Depends(lambda: None),
):
    """Get historical agent execution runs."""
    if not db:
        return {"runs": [], "total": 0}

    try:
        result = db.execute(
            text("""
                SELECT run_id, pipeline_type, status, started_at, completed_at,
                       total_duration_ms, agent_count, error
                FROM agent_runs
                WHERE user_id = :uid
                ORDER BY started_at DESC
                LIMIT :lim OFFSET :off
            """),
            {"uid": _get_user_id(user), "lim": limit, "off": offset},
        )
        runs = [
            {
                "run_id": row[0],
                "pipeline_type": row[1],
                "status": row[2],
                "started_at": row[3],
                "completed_at": row[4],
                "total_duration_ms": row[5],
                "agent_count": row[6],
                "error": row[7],
            }
            for row in result
        ]
        return {"runs": runs, "total": len(runs)}
    except Exception as e:
        logger.error(f"Failed to fetch run history: {e}")
        return {"runs": [], "total": 0, "error": str(e)}


@router.get("/runs/{run_id}")
async def get_run_details(
    run_id: str,
    user: dict = Depends(lambda: {"sub": "dev-user"}),
    db: Session = Depends(lambda: None),
):
    """Get detailed information about a specific run."""
    if not db:
        raise HTTPException(status_code=404, detail="Run not found")

    try:
        result = db.execute(
            text("""
                SELECT run_id, pipeline_type, status, started_at, completed_at,
                       total_duration_ms, final_output, error
                FROM agent_runs
                WHERE run_id = :rid AND user_id = :uid
            """),
            {"rid": run_id, "uid": _get_user_id(user)},
        )
        row = result.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Run not found")

        return {
            "run_id": row[0],
            "pipeline_type": row[1],
            "status": row[2],
            "started_at": row[3],
            "completed_at": row[4],
            "total_duration_ms": row[5],
            "final_output": row[6],
            "error": row[7],
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to fetch run {run_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/status")
async def get_agent_status(
    user: dict = Depends(lambda: {"sub": "dev-user"}),
):
    """Get overall agent system status and capabilities."""
    return {
        "status": "operational",
        "agents": [
            {"name": "enrich_lead", "status": "active", "description": "Lead enrichment via NIM"},
            {"name": "score_lead", "status": "active", "description": "ML-based lead scoring"},
            {"name": "draft_email", "status": "active", "description": "AI email generation"},
            {"name": "sync_crm", "status": "active", "description": "CRM synchronization"},
            {"name": "classify_reply", "status": "active", "description": "Reply intent classification"},
            {"name": "predict_conversion", "status": "active", "description": "Conversion probability prediction"},
            {"name": "predict_send_time", "status": "active", "description": "Optimal send time prediction"},
            {"name": "evaluate_ab_test", "status": "active", "description": "A/B test statistical analysis"},
            {"name": "analyze_call", "status": "active", "description": "Call sentiment and effectiveness analysis"},
            {"name": "coaching_recs", "status": "active", "description": "Real-time coaching recommendations"},
        ],
        "pipelines": [
            {"name": "new_lead", "agents": 4, "avg_duration_ms": 2500},
            {"name": "reply_processing", "agents": 3, "avg_duration_ms": 800},
            {"name": "call_analysis", "agents": 3, "avg_duration_ms": 1500},
            {"name": "optimization_cycle", "agents": 5, "avg_duration_ms": 10000},
        ],
        "timestamp": datetime.utcnow().isoformat(),
    }
