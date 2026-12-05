"""
FastAPI routes for Sprint 3: Autonomous Optimization & Revenue Intelligence.
"""

import os
import json
import logging
import time
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..database import get_db
from ..main import get_current_user
from ..agents.langgraph_optimization_workflow import (
    run_reply_analysis,
    run_conversion_prediction,
    run_send_time_prediction,
    run_ab_evaluation,
    run_full_optimization,
)
from ..agents.ab_testing_engine import generate_ab_variants, evaluate_ab_test, auto_promote_winner
from ..agents.send_time_optimizer import predict_send_time

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai/optimization", tags=["optimization"])


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class ReplyAnalysisRequest(BaseModel):
    reply_text: str = Field(..., min_length=1)
    lead_name: str = Field(default="")
    company: str = Field(default="")
    original_subject: str = Field(default="")

class ConversionPredictionRequest(BaseModel):
    lead_score: int = Field(default=0, ge=0, le=100)
    email_open_rate: float = Field(default=0, ge=0, le=1)
    email_click_rate: float = Field(default=0, ge=0, le=1)
    email_reply_rate: float = Field(default=0, ge=0, le=1)
    website_visits: int = Field(default=0)
    content_downloads: int = Field(default=0)
    webinar_attendance: int = Field(default=0)
    pricing_page_views: int = Field(default=0)
    industry: str = Field(default="")
    company_size: str = Field(default="")

class SendTimeRequest(BaseModel):
    industry: str = Field(default="")
    company_size: str = Field(default="")
    timezone: str = Field(default="UTC")
    historical_opens: int = Field(default=0)
    historical_clicks: int = Field(default=0)
    historical_replies: int = Field(default=0)

class ABTestEvaluateRequest(BaseModel):
    test_id: str = Field(...)
    variants: List[Dict[str, Any]] = Field(...)
    test_metric: str = Field(default="open_rate")
    min_sample_size: int = Field(default=100)
    confidence_threshold: float = Field(default=95.0)

class ABVariantGenerateRequest(BaseModel):
    base_content: str = Field(..., min_length=1)
    variant_type: str = Field(default="subject")
    lead_name: str = Field(default="")
    company: str = Field(default="")
    industry: str = Field(default="")
    num_variants: int = Field(default=2, ge=2, le=6)


# ---------------------------------------------------------------------------
# Helper: log AI operations (reuse pattern from ai_routes)
# ---------------------------------------------------------------------------

def _log_ai_op(db: Session, user_id: str, operation: str, input_s: str, output_s: str, latency_ms: int, success: bool = True):
    try:
        db.execute(text("""INSERT INTO ai_generation_logs (user_id, operation, model, input_summary, output_summary, latency_ms, success)
            VALUES (:uid, :op, 'optimization', :inp, :out, :lat, :ok)"""),
            {"uid": user_id, "op": operation, "inp": input_s[:500], "out": output_s[:500], "lat": latency_ms, "ok": success})
        db.commit()
    except Exception as e:
        logger.error(f"Log write failed: {e}")


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.post("/analyze-reply")
async def analyze_reply(
    req: ReplyAnalysisRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Classify reply intent and generate recommended actions."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = run_reply_analysis({
            "reply_text": req.reply_text,
            "lead_name": req.lead_name,
            "company": req.company,
            "generated_email": {"subject": req.original_subject},
        })
        reply_data = result.get("reply_analysis", {})
        latency_ms = int((time.time() - start) * 1000)

        db.execute(text("""
            INSERT INTO reply_analysis (user_id, lead_name, company, reply_text, intent,
                confidence, recommended_action, opportunity_score, sentiment, key_phrases, follow_up_template, crm_update)
            VALUES (:uid, :lname, :comp, :rtext, :intent,
                :conf, :raction, :oscore, :sent, :kp, :ftemplate, :crm)
        """), {
            "uid": user_id, "lname": req.lead_name, "comp": req.company,
            "rtext": req.reply_text[:2000], "intent": reply_data.get("intent", "other"),
            "conf": reply_data.get("confidence", 0), "raction": reply_data.get("recommended_action", ""),
            "oscore": reply_data.get("opportunity_score", 0), "sent": reply_data.get("sentiment", "neutral"),
            "kp": reply_data.get("key_phrases", []), "ftemplate": reply_data.get("follow_up_template", ""),
            "crm": json.dumps(reply_data.get("crm_update", {})),
        })
        db.commit()

        _log_ai_op(db, user_id, "analyze_reply", f"{req.lead_name}@{req.company}",
                    reply_data.get("intent", ""), latency_ms)

        return reply_data

    except Exception as e:
        logger.error(f"Reply analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/predict-conversion")
async def predict_conversion_endpoint(
    req: ConversionPredictionRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Predict reply, meeting, and close probabilities for a lead."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = run_conversion_prediction(req.model_dump())
        prediction = result.get("conversion_prediction", {})
        latency_ms = int((time.time() - start) * 1000)

        db.execute(text("""
            INSERT INTO conversion_predictions (user_id, lead_score, industry,
                reply_probability, meeting_probability, close_probability,
                features, prediction_confidence, model_version)
            VALUES (:uid, :lscore, :ind,
                :replyp, :meetp, :closep,
                :feat, :pconf, 'v1')
        """), {
            "uid": user_id, "lscore": req.lead_score, "ind": req.industry,
            "replyp": prediction.get("reply_probability", 0),
            "meetp": prediction.get("meeting_probability", 0),
            "closep": prediction.get("close_probability", 0),
            "feat": json.dumps(prediction.get("features", {})),
            "pconf": prediction.get("prediction_confidence", 0),
        })
        db.commit()

        _log_ai_op(db, user_id, "predict_conversion", f"score={req.lead_score}",
                    f"close={prediction.get('close_probability', 0)}%", latency_ms)

        return prediction

    except Exception as e:
        logger.error(f"Conversion prediction failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/predict-send-time")
async def predict_send_time_endpoint(
    req: SendTimeRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Predict optimal send time for a lead/segment."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = run_send_time_prediction(req.model_dump())
        send_time_data = result.get("send_time_prediction", {})
        latency_ms = int((time.time() - start) * 1000)

        db.execute(text("""
            INSERT INTO send_time_predictions (user_id, industry, company_size, timezone,
                best_send_time, best_send_day, confidence, historical_opens,
                historical_clicks, historical_replies, model_data)
            VALUES (:uid, :ind, :csize, :tz,
                :bst, :bsd, :conf, :hopens,
                :hclicks, :hreplies, :mdata)
        """), {
            "uid": user_id, "ind": req.industry, "csize": req.company_size,
            "tz": req.timezone,
            "bst": send_time_data.get("best_send_time", "09:00"),
            "bsd": send_time_data.get("best_send_day", "tuesday"),
            "conf": send_time_data.get("confidence", 0),
            "hopens": req.historical_opens, "hclicks": req.historical_clicks,
            "hreplies": req.historical_replies,
            "mdata": json.dumps(send_time_data.get("model_data", {})),
        })
        db.commit()

        _log_ai_op(db, user_id, "predict_send_time", f"{req.industry}/{req.company_size}",
                    send_time_data.get("best_send_time", ""), latency_ms)

        return send_time_data

    except Exception as e:
        logger.error(f"Send-time prediction failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/ab-test/evaluate")
async def evaluate_ab_test_endpoint(
    req: ABTestEvaluateRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Evaluate an A/B test and determine winner."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        result = run_ab_evaluation({
            "ab_test_variants": req.variants,
            "ab_test_metric": req.test_metric,
            "min_sample_size": req.min_sample_size,
            "confidence_threshold": req.confidence_threshold,
        })
        ab_result = result.get("ab_test_result", {})
        latency_ms = int((time.time() - start) * 1000)

        # If winner found, update the test and log optimization
        if ab_result.get("status") == "winner_determined" and req.test_id:
            winner_label = ab_result.get("winner", "")
            db.execute(text("""
                UPDATE ab_tests SET winner = :w, status = 'completed',
                    confidence_level = :conf, ended_at = now()
                WHERE id = :tid AND user_id = :uid
            """), {"w": winner_label, "conf": ab_result.get("confidence", 0),
                   "tid": req.test_id, "uid": user_id})

            db.execute(text("""
                INSERT INTO optimization_history (user_id, optimization_type, entity_type,
                    entity_id, after_state, confidence, reasoning, applied_automatically)
                VALUES (:uid, 'ab_test_winner', 'ab_test',
                    :eid, :after, :conf, :reason, true)
            """), {
                "uid": user_id, "eid": req.test_id,
                "after": json.dumps({"winner": winner_label}),
                "conf": ab_result.get("confidence", 0),
                "reason": f"Variant {winner_label} won with {ab_result.get('confidence', 0)}% confidence",
            })
            db.commit()

        _log_ai_op(db, user_id, "evaluate_ab_test", f"test={req.test_id}",
                    f"status={ab_result.get('status', '')}", latency_ms)

        return ab_result

    except Exception as e:
        logger.error(f"A/B evaluation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/ab-test/generate-variants")
async def generate_ab_variants_endpoint(
    req: ABVariantGenerateRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate A/B test variants using AI."""
    user_id = user.get("sub", "")
    start = time.time()

    try:
        variants = generate_ab_variants(
            base_content=req.base_content,
            variant_type=req.variant_type,
            lead_name=req.lead_name,
            company=req.company,
            industry=req.industry,
            num_variants=req.num_variants,
        )
        latency_ms = int((time.time() - start) * 1000)

        _log_ai_op(db, user_id, "generate_ab_variants",
                    f"{req.variant_type}: {req.base_content[:50]}",
                    f"{len(variants)} variants", latency_ms)

        return {"variants": variants}

    except Exception as e:
        logger.error(f"Variant generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/revenue-intelligence")
async def get_revenue_intelligence(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get revenue intelligence summary for the current user."""
    user_id = user.get("sub", "")

    try:
        # Pipeline generated (total deal value from deals)
        pipeline_result = db.execute(text("""
            SELECT COALESCE(SUM(deal_value), 0) FROM deals WHERE user_id = :uid
        """), {"uid": user_id}).scalar()

        # Meetings booked (deals in negotiation+ stages)
        meetings_result = db.execute(text("""
            SELECT COUNT(*) FROM deals WHERE user_id = :uid
            AND stage IN ('Negotiation', 'Closed Won')
        """), {"uid": user_id}).scalar()

        # Revenue influenced (closed won deals)
        revenue_result = db.execute(text("""
            SELECT COALESCE(SUM(deal_value), 0) FROM deals
            WHERE user_id = :uid AND stage = 'Closed Won'
        """), {"uid": user_id}).scalar()

        # Average conversion scores
        conversion_result = db.execute(text("""
            SELECT COALESCE(AVG(close_probability), 0), COALESCE(AVG(reply_probability), 0)
            FROM conversion_predictions WHERE user_id = :uid
        """), {"uid": user_id}).fetchone()

        # Average response time (from email events)
        response_result = db.execute(text("""
            SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (e2.created_at - e1.created_at)) / 3600), 0)
            FROM email_events e1
            JOIN email_events e2 ON e1.email_send_id = e2.email_send_id
                AND e2.event_type = 'reply' AND e1.event_type = 'sent'
            WHERE e1.user_id = :uid
        """), {"uid": user_id}).scalar()

        # Outreach efficiency (reply rate from campaigns)
        efficiency_result = db.execute(text("""
            SELECT COALESCE(AVG(reply_rate), 0) FROM campaigns WHERE user_id = :uid AND sent > 0
        """), {"uid": user_id}).scalar()

        ai_conversion_score = float(conversion_result[0]) if conversion_result else 0
        avg_reply_prob = float(conversion_result[1]) if conversion_result else 0

        return {
            "pipeline_generated": float(pipeline_result or 0),
            "meetings_booked": int(meetings_result or 0),
            "revenue_influenced": float(revenue_result or 0),
            "ai_conversion_score": round(ai_conversion_score, 1),
            "avg_reply_probability": round(avg_reply_prob, 1),
            "avg_response_time_hours": round(float(response_result or 0), 1),
            "outreach_efficiency_score": round(float(efficiency_result or 0), 1),
        }

    except Exception as e:
        logger.error(f"Revenue intelligence failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/optimization-history")
async def get_optimization_history(
    limit: int = 20,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get recent AI optimization decisions."""
    user_id = user.get("sub", "")

    result = db.execute(text("""
        SELECT id, optimization_type, entity_type, entity_id,
               metric_before, metric_after, improvement_pct,
               confidence, reasoning, applied_automatically, created_at
        FROM optimization_history
        WHERE user_id = :uid
        ORDER BY created_at DESC
        LIMIT :lim
    """), {"uid": user_id, "lim": limit}).fetchall()

    return [
        {
            "id": str(r[0]), "optimization_type": r[1], "entity_type": r[2],
            "entity_id": r[3], "metric_before": float(r[4] or 0),
            "metric_after": float(r[5] or 0), "improvement_pct": float(r[6] or 0),
            "confidence": float(r[7] or 0), "reasoning": r[8],
            "applied_automatically": r[9], "created_at": str(r[10]),
        }
        for r in result
    ]


@router.get("/reply-analysis")
async def get_reply_analyses(
    limit: int = 20,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get recent reply analyses."""
    user_id = user.get("sub", "")

    result = db.execute(text("""
        SELECT id, lead_name, company, intent, confidence, sentiment,
               recommended_action, opportunity_score, created_at
        FROM reply_analysis
        WHERE user_id = :uid
        ORDER BY created_at DESC
        LIMIT :lim
    """), {"uid": user_id, "lim": limit}).fetchall()

    return [
        {
            "id": str(r[0]), "lead_name": r[1], "company": r[2],
            "intent": r[3], "confidence": float(r[4] or 0),
            "sentiment": r[5], "recommended_action": r[6],
            "opportunity_score": r[7], "created_at": str(r[8]),
        }
        for r in result
    ]


@router.get("/conversion-predictions")
async def get_conversion_predictions(
    limit: int = 20,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get recent conversion predictions."""
    user_id = user.get("sub", "")

    result = db.execute(text("""
        SELECT id, lead_score, reply_probability, meeting_probability,
               close_probability, prediction_confidence, model_version, created_at
        FROM conversion_predictions
        WHERE user_id = :uid
        ORDER BY created_at DESC
        LIMIT :lim
    """), {"uid": user_id, "lim": limit}).fetchall()

    return [
        {
            "id": str(r[0]), "lead_score": r[1],
            "reply_probability": float(r[2] or 0),
            "meeting_probability": float(r[3] or 0),
            "close_probability": float(r[4] or 0),
            "prediction_confidence": float(r[5] or 0),
            "model_version": r[6], "created_at": str(r[7]),
        }
        for r in result
    ]
