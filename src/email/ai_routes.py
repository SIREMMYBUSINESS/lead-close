"""
FastAPI routes for AI Email Generation endpoints.
Integrates with LangGraph workflow and Supabase for persistence.
"""

import os
import json
import logging
import time
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..database import get_db
from ..main import get_current_user
from ..agents.langgraph_email_workflow import (
    run_email_generation,
    run_lead_research_only,
    run_subject_generation_only,
    run_quality_review_only,
)
from ..agents.followup_sequence_agent import (
    generate_followup_sequence,
    enrich_sequence_with_context,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["ai"])

# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class LeadInput(BaseModel):
    lead_name: str = Field(..., min_length=1, max_length=200)
    company: str = Field(..., min_length=1, max_length=200)
    industry: str = Field(default="", max_length=100)
    job_title: str = Field(default="", max_length=200)
    company_size: str = Field(default="")
    website: str = Field(default="")
    lead_score: int = Field(default=0, ge=0, le=100)
    pain_points: List[str] = Field(default_factory=list)
    recent_activity: str = Field(default="")


class EmailGenerationRequest(LeadInput):
    personalization_level: int = Field(default=1, ge=1, le=3)
    tone: str = Field(default="professional")
    email_type: str = Field(default="introduction")
    campaign_id: str = Field(default="")

    class Config:
        json_schema_extra = {
            "example": {
                "lead_name": "John Smith",
                "company": "Acme Corp",
                "industry": "SaaS",
                "job_title": "VP Sales",
                "personalization_level": 2,
                "tone": "professional",
                "email_type": "introduction",
            }
        }


class SubjectGenerationRequest(BaseModel):
    lead_name: str = Field(..., min_length=1)
    company: str = Field(..., min_length=1)
    industry: str = Field(default="")
    email_topic: str = Field(default="introduction")
    generated_email_id: str = Field(default="")


class FollowupSequenceRequest(LeadInput):
    tone: str = Field(default="professional")
    total_steps: int = Field(default=4, ge=2, le=8)
    campaign_id: str = Field(default="")


class QualityReviewRequest(BaseModel):
    subject: str = Field(..., min_length=1)
    email_body: str = Field(..., min_length=1)
    cta: str = Field(default="")
    lead_name: str = Field(default="")
    company: str = Field(default="")
    industry: str = Field(default="")


class ResearchResponse(BaseModel):
    opportunity_summary: str = ""
    pain_points: List[str] = []
    recommended_pitch: str = ""
    personalization_snippets: List[Any] = []
    outreach_angle: str = ""
    business_opportunities: List[str] = []


class GeneratedEmailResponse(BaseModel):
    subject: str = ""
    email_body: str = ""
    cta: str = ""
    confidence_score: int = 0
    quality_score: int = 0
    spam_risk: str = "low"
    is_recommended: bool = True
    subject_variants: List[Dict[str, Any]] = []
    quality_details: Dict[str, Any] = {}
    improvement_suggestions: List[str] = []
    lead_research: Dict[str, Any] = {}
    latency_ms: int = 0


class SequenceResponse(BaseModel):
    sequence_name: str = ""
    steps: List[Dict[str, Any]] = []


# ---------------------------------------------------------------------------
# Helper: log AI operations
# ---------------------------------------------------------------------------

def _log_ai_operation(
    db: Session,
    user_id: str,
    operation: str,
    model: str,
    input_summary: str,
    output_summary: str,
    latency_ms: int,
    success: bool = True,
    error: str = "",
):
    try:
        db.execute(
            text("""
                INSERT INTO ai_generation_logs
                    (user_id, operation, model, input_summary, output_summary,
                     latency_ms, success, error_message)
                VALUES (:uid, :op, :model, :inp, :out, :lat, :ok, :err)
            """),
            {
                "uid": user_id,
                "op": operation,
                "model": model,
                "inp": input_summary[:500],
                "out": output_summary[:500],
                "lat": latency_ms,
                "ok": success,
                "err": error,
            },
        )
        db.commit()
    except Exception as e:
        logger.error(f"AI log write failed: {e}")


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.post("/generate-email", response_model=GeneratedEmailResponse)
async def generate_email(
    req: EmailGenerationRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Full AI email generation pipeline: research -> write -> subjects -> review."""
    user_id = user.get("sub", "")
    start = time.time()

    input_data = {
        "lead_name": req.lead_name,
        "company": req.company,
        "industry": req.industry,
        "job_title": req.job_title,
        "company_size": req.company_size,
        "website": req.website,
        "lead_score": req.lead_score,
        "pain_points": req.pain_points,
        "recent_activity": req.recent_activity,
        "personalization_level": req.personalization_level,
        "tone": req.tone,
        "email_type": req.email_type,
    }

    try:
        result = run_email_generation(input_data)
        latency_ms = int((time.time() - start) * 1000)
        final = result.get("final_email", {})

        # Persist to ai_generated_emails
        insert_result = db.execute(
            text("""
                INSERT INTO ai_generated_emails
                    (user_id, campaign_id, lead_name, company, industry, job_title,
                     personalization_level, email_type, subject, email_body, cta,
                     tone, confidence_score, quality_score, spam_risk, is_recommended,
                     generation_config, status)
                VALUES (:uid, :cid, :lname, :comp, :ind, :jtitle,
                    :plevel, :etype, :subj, :body, :cta,
                    :tone, :conf, :qual, :spam, :rec,
                    :config, 'draft')
                RETURNING id
            """),
            {
                "uid": user_id,
                "cid": req.campaign_id or None,
                "lname": req.lead_name,
                "comp": req.company,
                "ind": req.industry,
                "jtitle": req.job_title,
                "plevel": req.personalization_level,
                "etype": req.email_type,
                "subj": final.get("subject", ""),
                "body": final.get("email_body", ""),
                "cta": final.get("cta", ""),
                "tone": req.tone,
                "conf": final.get("confidence_score", 0),
                "qual": final.get("quality_score", 0),
                "spam": final.get("spam_risk", "low"),
                "rec": final.get("is_recommended", True),
                "config": json.dumps({"personalization_level": req.personalization_level}),
            },
        )
        generated_email_id = str(insert_result.scalar())
        db.commit()

        # Persist subject variants
        for variant in result.get("subject_variants", []):
            db.execute(
                text("""
                    INSERT INTO subject_variants
                        (user_id, generated_email_id, variant_text, variant_type,
                         predicted_open_rate, spam_risk_score, confidence_score)
                    VALUES (:uid, :geid, :vtext, :vtype, :por, :srs, :cs)
                """),
                {
                    "uid": user_id,
                    "geid": generated_email_id or None,
                    "vtext": variant.get("variant_text", ""),
                    "vtype": variant.get("variant_type", "curiosity"),
                    "por": variant.get("predicted_open_rate", 0),
                    "srs": variant.get("spam_risk_score", 0),
                    "cs": variant.get("confidence_score", 0),
                },
            )
        db.commit()

        _log_ai_operation(
            db, user_id, "generate_email",
            os.getenv("LLM_PROVIDER", "openai"),
            f"{req.lead_name}@{req.company}",
            final.get("subject", "")[:100],
            latency_ms,
        )

        return GeneratedEmailResponse(
            subject=final.get("subject", ""),
            email_body=final.get("email_body", ""),
            cta=final.get("cta", ""),
            confidence_score=final.get("confidence_score", 0),
            quality_score=final.get("quality_score", 0),
            spam_risk=final.get("spam_risk", "low"),
            is_recommended=final.get("is_recommended", True),
            subject_variants=result.get("subject_variants", []),
            quality_details=final.get("quality_details", {}),
            improvement_suggestions=final.get("improvement_suggestions", []),
            lead_research=result.get("lead_research", {}),
            latency_ms=latency_ms,
        )

    except Exception as e:
        logger.error(f"Email generation failed: {e}")
        _log_ai_operation(
            db, user_id, "generate_email", "error", "",
            "", 0, False, str(e),
        )
        raise HTTPException(status_code=500, detail=f"AI generation failed: {e}")


@router.post("/research-lead", response_model=ResearchResponse)
async def research_lead(
    req: LeadInput,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Run lead research intelligence only."""
    user_id = user.get("sub", "")
    start = time.time()

    input_data = {
        "lead_name": req.lead_name,
        "company": req.company,
        "industry": req.industry,
        "job_title": req.job_title,
        "company_size": req.company_size,
        "website": req.website,
        "lead_score": req.lead_score,
        "pain_points": req.pain_points,
        "recent_activity": req.recent_activity,
    }

    try:
        result = run_lead_research_only(input_data)
        research = result.get("lead_research", {})
        latency_ms = int((time.time() - start) * 1000)

        db.execute(
            text("""
                INSERT INTO lead_research
                    (user_id, lead_name, company, industry, job_title, company_size,
                     website, lead_score, pain_points, recent_activity,
                     opportunity_summary, recommended_pitch, personalization_snippets,
                     outreach_angle, business_opportunities, research_data, status)
                VALUES (:uid, :lname, :comp, :ind, :jtitle, :csize,
                    :web, :lscore, :pp, :ract,
                    :osum, :rpitch, :psnippets,
                    :oangle, :bopps, :rdata, 'completed')
                RETURNING id
            """),
            {
                "uid": user_id,
                "lname": req.lead_name,
                "comp": req.company,
                "ind": req.industry,
                "jtitle": req.job_title,
                "csize": req.company_size,
                "web": req.website,
                "lscore": req.lead_score,
                "pp": req.pain_points,
                "ract": req.recent_activity,
                "osum": research.get("opportunity_summary", ""),
                "rpitch": research.get("recommended_pitch", ""),
                "psnippets": json.dumps(research.get("personalization_snippets", [])),
                "oangle": research.get("outreach_angle", ""),
                "bopps": research.get("business_opportunities", []),
                "rdata": json.dumps(research),
            },
        )
        db.commit()

        _log_ai_operation(db, user_id, "research_lead", os.getenv("LLM_PROVIDER", "openai"),
                          f"{req.lead_name}@{req.company}", research.get("opportunity_summary", "")[:100],
                          latency_ms)

        return ResearchResponse(
            opportunity_summary=research.get("opportunity_summary", ""),
            pain_points=research.get("pain_points", []),
            recommended_pitch=research.get("recommended_pitch", ""),
            personalization_snippets=research.get("personalization_snippets", []),
            outreach_angle=research.get("outreach_angle", ""),
            business_opportunities=research.get("business_opportunities", []),
        )

    except Exception as e:
        logger.error(f"Lead research failed: {e}")
        raise HTTPException(status_code=500, detail=f"Research failed: {e}")


@router.post("/generate-subjects")
async def generate_subjects(
    req: SubjectGenerationRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate subject line variants for a given lead/email."""
    user_id = user.get("sub", "")
    start = time.time()

    input_data = {
        "lead_name": req.lead_name,
        "company": req.company,
        "industry": req.industry,
        "generated_email": {"subject": req.email_topic},
    }

    try:
        result = run_subject_generation_only(input_data)
        variants = result.get("subject_variants", [])
        latency_ms = int((time.time() - start) * 1000)

        for v in variants:
            db.execute(
                text("""
                    INSERT INTO subject_variants
                        (user_id, generated_email_id, variant_text, variant_type,
                         predicted_open_rate, spam_risk_score, confidence_score)
                    VALUES (:uid, :geid, :vtext, :vtype, :por, :srs, :cs)
                """),
                {
                    "uid": user_id,
                    "geid": req.generated_email_id or None,
                    "vtext": v.get("variant_text", ""),
                    "vtype": v.get("variant_type", "curiosity"),
                    "por": v.get("predicted_open_rate", 0),
                    "srs": v.get("spam_risk_score", 0),
                    "cs": v.get("confidence_score", 0),
                },
            )
        db.commit()

        _log_ai_operation(db, user_id, "generate_subjects", os.getenv("LLM_PROVIDER", "openai"),
                          f"{req.lead_name}@{req.company}", f"{len(variants)} variants", latency_ms)

        return {"variants": variants, "latency_ms": latency_ms}

    except Exception as e:
        logger.error(f"Subject generation failed: {e}")
        raise HTTPException(status_code=500, detail=f"Subject generation failed: {e}")


@router.post("/generate-sequence", response_model=SequenceResponse)
async def generate_sequence(
    req: FollowupSequenceRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate a multi-step follow-up email sequence."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = generate_followup_sequence(
            lead_name=req.lead_name,
            company=req.company,
            industry=req.industry,
            pain_points=req.pain_points,
            outreach_angle="",
            tone=req.tone,
            total_steps=req.total_steps,
        )
        latency_ms = int((time.time() - start) * 1000)

        db.execute(
            text("""
                INSERT INTO email_sequences
                    (user_id, campaign_id, name, total_steps,
                     delay_between_days, status, context_memory)
                VALUES (:uid, :cid, :name, :steps,
                    :delays, 'draft', :ctx)
                RETURNING id
            """),
            {
                "uid": user_id,
                "cid": req.campaign_id or None,
                "name": result.get("sequence_name", f"Sequence: {req.company}"),
                "steps": req.total_steps,
                "delays": [s.get("delay_days", 3) for s in result.get("steps", [])],
                "ctx": json.dumps({"lead_name": req.lead_name, "company": req.company}),
            },
        )
        db.commit()

        _log_ai_operation(db, user_id, "generate_sequence", os.getenv("LLM_PROVIDER", "openai"),
                          f"{req.lead_name}@{req.company}", f"{len(result.get('steps', []))} steps",
                          latency_ms)

        return SequenceResponse(
            sequence_name=result.get("sequence_name", ""),
            steps=result.get("steps", []),
        )

    except Exception as e:
        logger.error(f"Sequence generation failed: {e}")
        raise HTTPException(status_code=500, detail=f"Sequence generation failed: {e}")


@router.post("/review-quality")
async def review_quality(
    req: QualityReviewRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Review email quality: relevance, personalization, clarity, spam risk, CTA."""
    user_id = user.get("sub", "")
    start = time.time()

    input_data = {
        "generated_email": {
            "subject": req.subject,
            "email_body": req.email_body,
            "cta": req.cta,
        },
        "lead_name": req.lead_name,
        "company": req.company,
        "industry": req.industry,
    }

    try:
        result = run_quality_review_only(input_data)
        review = result.get("quality_review", {})
        latency_ms = int((time.time() - start) * 1000)

        _log_ai_operation(db, user_id, "quality_review", os.getenv("LLM_PROVIDER", "openai"),
                          req.subject[:100], f"Score: {review.get('quality_score', 0)}",
                          latency_ms)

        return review

    except Exception as e:
        logger.error(f"Quality review failed: {e}")
        raise HTTPException(status_code=500, detail=f"Quality review failed: {e}")


@router.get("/generated-emails")
async def get_generated_emails(
    limit: int = 20,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get recent AI-generated emails for the current user."""
    user_id = user.get("sub", "")

    result = db.execute(
        text("""
            SELECT id, lead_name, company, industry, personalization_level,
                   email_type, subject, cta, tone, confidence_score,
                   quality_score, spam_risk, is_recommended, status, created_at
            FROM ai_generated_emails
            WHERE user_id = :uid
            ORDER BY created_at DESC
            LIMIT :lim
        """),
        {"uid": user_id, "lim": limit},
    )

    emails = []
    for row in result.fetchall():
        emails.append({
            "id": str(row[0]),
            "lead_name": row[1],
            "company": row[2],
            "industry": row[3],
            "personalization_level": row[4],
            "email_type": row[5],
            "subject": row[6],
            "cta": row[7],
            "tone": row[8],
            "confidence_score": row[9],
            "quality_score": row[10],
            "spam_risk": row[11],
            "is_recommended": row[12],
            "status": row[13],
            "created_at": str(row[14]),
        })
    return emails


@router.get("/lead-research")
async def get_lead_researches(
    limit: int = 20,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get recent lead researches for the current user."""
    user_id = user.get("sub", "")

    result = db.execute(
        text("""
            SELECT id, lead_name, company, industry, job_title, lead_score,
                   pain_points, opportunity_summary, recommended_pitch,
                   outreach_angle, created_at
            FROM lead_research
            WHERE user_id = :uid
            ORDER BY created_at DESC
            LIMIT :lim
        """),
        {"uid": user_id, "lim": limit},
    )

    researches = []
    for row in result.fetchall():
        researches.append({
            "id": str(row[0]),
            "lead_name": row[1],
            "company": row[2],
            "industry": row[3],
            "job_title": row[4],
            "lead_score": row[5],
            "pain_points": row[6],
            "opportunity_summary": row[7],
            "recommended_pitch": row[8],
            "outreach_angle": row[9],
            "created_at": str(row[10]),
        })
    return researches


@router.get("/sequences")
async def get_sequences(
    limit: int = 20,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get email sequences for the current user."""
    user_id = user.get("sub", "")

    result = db.execute(
        text("""
            SELECT id, name, status, total_steps, current_step,
                   delay_between_days, reply_detected, created_at
            FROM email_sequences
            WHERE user_id = :uid
            ORDER BY created_at DESC
            LIMIT :lim
        """),
        {"uid": user_id, "lim": limit},
    )

    sequences = []
    for row in result.fetchall():
        sequences.append({
            "id": str(row[0]),
            "name": row[1],
            "status": row[2],
            "total_steps": row[3],
            "current_step": row[4],
            "delay_between_days": row[5],
            "reply_detected": row[6],
            "created_at": str(row[7]),
        })
    return sequences
