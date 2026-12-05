"""
Email Automation API Routes
FastAPI endpoints for SendGrid-powered email sending, metrics, and webhook processing.
"""

import os
import json
import time
import logging
from typing import Optional, List, Dict, Any
from datetime import datetime, date

import httpx
from fastapi import APIRouter, Depends, HTTPException, status, Request, Query
from pydantic import BaseModel, EmailStr, Field, validator
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..database import get_db
from ..main import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/email", tags=["email"])

SENDGRID_API_KEY = os.getenv("SENDGRID_API_KEY", "")
SENDGRID_API_URL = "https://api.sendgrid.com/v3"
VERIFIED_SENDER = os.getenv("SENDGRID_VERIFIED_SENDER", "noreply@leadclose.ai")


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class SendEmailRequest(BaseModel):
    to: EmailStr
    to_name: str = Field(default="", max_length=200)
    subject: str = Field(..., min_length=1, max_length=500)
    html: str = Field(default="")
    text: str = Field(default="")
    template_id: str = Field(default="")
    template_db_id: str = Field(default="")
    campaign_id: str = Field(default="")
    dynamic_data: Dict[str, Any] = Field(default_factory=dict)

    @validator("subject")
    def subject_not_blank(cls, v):
        if not v.strip():
            raise ValueError("Subject cannot be blank")
        return v


class BulkSendRequest(BaseModel):
    recipients: List[Dict[str, Any]] = Field(..., min_length=1, max_length=1000)
    subject: str = Field(..., min_length=1, max_length=500)
    html: str = Field(default="")
    text: str = Field(default="")
    template_id: str = Field(default="")
    template_db_id: str = Field(default="")
    campaign_id: str = Field(default="")

    @validator("recipients")
    def recipients_valid(cls, v):
        for r in v:
            if "email" not in r or not r["email"]:
                raise ValueError("Each recipient must have an email")
        return v


class WebhookEvent(BaseModel):
    sg_event_id: str = ""
    sg_message_id: str = ""
    event: str
    email: str
    timestamp: int = 0
    url: str = ""
    useragent: str = ""
    ip: str = ""
    reason: str = ""
    tls: bool = True
    scope: str = ""
    campaign_id: str = ""
    template_db_id: str = ""
    user_id: str = ""


class MetricsResponse(BaseModel):
    total_sent: int = 0
    delivery_rate: float = 0.0
    open_rate: float = 0.0
    click_rate: float = 0.0
    reply_rate: float = 0.0
    bounce_rate: float = 0.0
    unsubscribe_rate: float = 0.0


class TemplateResponse(BaseModel):
    id: str
    name: str
    subject: str
    category: str
    ai_optimized: bool
    open_rate: float
    reply_rate: float
    total_sent: int = 0


class CampaignResponse(BaseModel):
    id: str
    campaign_name: str
    channel: str
    status: str
    audience_size: int
    sent: int
    opened: int
    replied: int
    open_rate: float
    reply_rate: float


# ---------------------------------------------------------------------------
# SendGrid HTTP helper
# ---------------------------------------------------------------------------

async def _sendgrid_request(
    endpoint: str,
    method: str = "POST",
    body: Optional[dict] = None,
) -> tuple[Any, int]:
    if not SENDGRID_API_KEY:
        raise HTTPException(status_code=500, detail="SendGrid API key not configured")

    headers = {
        "Authorization": f"Bearer {SENDGRID_API_KEY}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.request(
            method,
            f"{SENDGRID_API_URL}{endpoint}",
            headers=headers,
            json=body,
        )
    try:
        data = resp.json()
    except Exception:
        data = resp.text
    return data, resp.status_code


# ---------------------------------------------------------------------------
# Suppression check
# ---------------------------------------------------------------------------

async def _is_suppressed(db: Session, user_id: str, email: str) -> bool:
    result = db.execute(
        text("SELECT 1 FROM email_suppressions WHERE user_id = :uid AND email = :email LIMIT 1"),
        {"uid": user_id, "email": email},
    )
    return result.fetchone() is not None


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.post("/send", status_code=200)
async def send_email(
    req: SendEmailRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a single email via SendGrid and record it in email_sends."""
    user_id = user.get("sub", "")

    if await _is_suppressed(db, user_id, req.to):
        raise HTTPException(status_code=400, detail="Recipient is on suppression list")

    from_email = VERIFIED_SENDER
    custom_args = {"user_id": user_id}
    if req.campaign_id:
        custom_args["campaign_id"] = req.campaign_id
    if req.template_db_id:
        custom_args["template_db_id"] = req.template_db_id

    payload: Dict[str, Any] = {
        "from": {"email": from_email, "name": "LeadClose AI"},
        "subject": req.subject,
        "custom_args": custom_args,
    }

    if req.template_id:
        payload["template_id"] = req.template_id
        payload["personalizations"] = [{
            "to": [{"email": req.to, "name": req.to_name}],
            "dynamic_template_data": req.dynamic_data,
        }]
    else:
        payload["personalizations"] = [{
            "to": [{"email": req.to, "name": req.to_name}],
        }]
        content = []
        if req.html:
            content.append({"type": "text/html", "value": req.html})
        if req.text:
            content.append({"type": "text/plain", "value": req.text})
        if content:
            payload["content"] = content

    try:
        data, status_code = await _sendgrid_request("/mail/send", "POST", payload)
    except Exception as e:
        logger.error(f"SendGrid request failed: {e}")
        raise HTTPException(status_code=502, detail="Email service unavailable")

    if status_code == 202:
        sg_msg_id = data if isinstance(data, str) else ""
        db.execute(
            text("""
                INSERT INTO email_sends (user_id, campaign_id, template_id, recipient_email,
                    recipient_name, sender_email, subject, body_html, body_text,
                    sg_message_id, status, sendgrid_response, sent_at)
                VALUES (:uid, :cid, :tid, :remail, :rname, :semail, :subj,
                    :html, :txt, :sgid, 'sent', :resp, NOW())
            """),
            {
                "uid": user_id,
                "cid": req.campaign_id or None,
                "tid": req.template_db_id or None,
                "remail": req.to,
                "rname": req.to_name,
                "semail": from_email,
                "subj": req.subject,
                "html": req.html,
                "txt": req.text,
                "sgid": sg_msg_id,
                "resp": json.dumps({"accepted": True}),
            },
        )
        db.commit()

        if req.campaign_id:
            _update_campaign_sent(db, req.campaign_id)

        return {"success": True, "sg_message_id": sg_msg_id}

    errors = data.get("errors", []) if isinstance(data, dict) else []
    msg = "; ".join(e.get("message", "") for e in errors) or f"SendGrid returned {status_code}"
    raise HTTPException(status_code=502, detail=msg)


@router.post("/send-bulk", status_code=200)
async def send_bulk(
    req: BulkSendRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send bulk emails (up to 1000 per request) via SendGrid."""
    user_id = user.get("sub", "")

    # Filter suppressed recipients
    suppressed_result = db.execute(
        text("SELECT email FROM email_suppressions WHERE user_id = :uid"),
        {"uid": user_id},
    )
    suppressed = {row[0] for row in suppressed_result.fetchall()}
    recipients = [r for r in req.recipients if r.get("email") not in suppressed]

    if not recipients:
        raise HTTPException(status_code=400, detail="All recipients are suppressed")

    from_email = VERIFIED_SENDER
    custom_args = {"user_id": user_id}
    if req.campaign_id:
        custom_args["campaign_id"] = req.campaign_id

    personalizations = []
    for r in recipients:
        p = {
            "to": [{"email": r["email"], "name": r.get("name", "")}],
            "custom_args": {**custom_args},
        }
        if r.get("dynamic_data"):
            p["dynamic_template_data"] = r["dynamic_data"]
        personalizations.append(p)

    payload: Dict[str, Any] = {
        "from": {"email": from_email, "name": "LeadClose AI"},
        "subject": req.subject,
        "personalizations": personalizations,
    }

    if req.template_id:
        payload["template_id"] = req.template_id
    else:
        if req.html:
            payload["content"] = [{"type": "text/html", "value": req.html}]

    try:
        data, status_code = await _sendgrid_request("/mail/send", "POST", payload)
    except Exception as e:
        logger.error(f"Bulk SendGrid request failed: {e}")
        raise HTTPException(status_code=502, detail="Email service unavailable")

    if status_code == 202:
        sg_msg_id = data if isinstance(data, str) else ""

        for r in recipients:
            db.execute(
                text("""
                    INSERT INTO email_sends (user_id, campaign_id, template_id, recipient_email,
                        recipient_name, sender_email, subject, body_html, sg_message_id,
                        status, sendgrid_response, sent_at)
                    VALUES (:uid, :cid, :tid, :remail, :rname, :semail, :subj,
                        :html, :sgid, 'sent', :resp, NOW())
                """),
                {
                    "uid": user_id,
                    "cid": req.campaign_id or None,
                    "tid": req.template_db_id or None,
                    "remail": r["email"],
                    "rname": r.get("name", ""),
                    "semail": from_email,
                    "subj": req.subject,
                    "html": req.html,
                    "sgid": sg_msg_id,
                    "resp": json.dumps({"accepted": True}),
                },
            )
        db.commit()

        if req.campaign_id:
            _update_campaign_sent(db, req.campaign_id, count=len(recipients))

        return {"success": True, "total_sent": len(recipients), "sg_message_id": sg_msg_id}

    errors = data.get("errors", []) if isinstance(data, dict) else []
    msg = "; ".join(e.get("message", "") for e in errors) or f"SendGrid returned {status_code}"
    raise HTTPException(status_code=502, detail=msg)


@router.get("/metrics", response_model=MetricsResponse)
async def get_metrics(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get aggregated email KPI metrics."""
    user_id = user.get("sub", "")

    sent_q = "SELECT COUNT(*) FROM email_sends WHERE user_id = :uid AND status = 'sent'"
    event_q = "SELECT event_type, COUNT(*) as cnt, COUNT(DISTINCT email) as unique_cnt FROM email_events WHERE user_id = :uid"

    params = {"uid": user_id}
    if start_date:
        sent_q += " AND sent_at >= :sd"
        event_q += " AND timestamp >= :sd"
        params["sd"] = start_date
    if end_date:
        sent_q += " AND sent_at <= :ed"
        event_q += " AND timestamp <= :ed"
        params["ed"] = end_date

    event_q += " GROUP BY event_type"

    sent_result = db.execute(text(sent_q), params)
    total_sent = sent_result.scalar() or 0

    event_result = db.execute(text(event_q), params)
    counts: Dict[str, int] = {}
    unique_counts: Dict[str, int] = {}
    for row in event_result.fetchall():
        counts[row[0]] = row[1]
        unique_counts[row[0]] = row[2]

    delivered = counts.get("delivered", 0)
    unique_opens = unique_counts.get("open", 0)
    unique_clicks = unique_counts.get("click", 0)
    bounced = counts.get("bounce", 0) + counts.get("dropped", 0)
    unsubscribed = counts.get("unsubscribe", 0)

    return MetricsResponse(
        total_sent=total_sent,
        delivery_rate=round(delivered / total_sent * 100, 1) if total_sent > 0 else 0,
        open_rate=round(unique_opens / delivered * 100, 1) if delivered > 0 else 0,
        click_rate=round(unique_clicks / delivered * 100, 1) if delivered > 0 else 0,
        reply_rate=0,
        bounce_rate=round(bounced / total_sent * 100, 1) if total_sent > 0 else 0,
        unsubscribe_rate=round(unsubscribed / delivered * 100, 1) if delivered > 0 else 0,
    )


@router.get("/templates", response_model=List[TemplateResponse])
async def get_templates(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get email templates with aggregated performance metrics."""
    user_id = user.get("sub", "")

    result = db.execute(
        text("""
            SELECT t.id, t.name, t.subject, t.category, t.ai_optimized,
                t.open_rate, t.reply_rate,
                COALESCE(s.sent_count, 0) as total_sent
            FROM email_templates t
            LEFT JOIN (
                SELECT template_id, COUNT(*) as sent_count
                FROM email_sends
                WHERE user_id = :uid AND status = 'sent'
                GROUP BY template_id
            ) s ON s.template_id = t.id
            WHERE t.user_id = :uid AND t.is_active = true
            ORDER BY t.created_at DESC
        """),
        {"uid": user_id},
    )

    templates = []
    for row in result.fetchall():
        templates.append(TemplateResponse(
            id=str(row[0]),
            name=row[1],
            subject=row[2],
            category=row[3],
            ai_optimized=row[4],
            open_rate=float(row[5] or 0),
            reply_rate=float(row[6] or 0),
            total_sent=row[7],
        ))
    return templates


@router.get("/campaigns", response_model=List[CampaignResponse])
async def get_campaigns(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get campaigns with real metrics from email_events aggregation."""
    user_id = user.get("sub", "")
    result = db.execute(
        text("""
            SELECT id, campaign_name, channel, status, audience_size,
                sent, opened, replied, open_rate, reply_rate
            FROM campaigns
            WHERE user_id = :uid
            ORDER BY created_at DESC
        """),
        {"uid": user_id},
    )

    campaigns = []
    for row in result.fetchall():
        campaigns.append(CampaignResponse(
            id=str(row[0]),
            campaign_name=row[1],
            channel=row[2],
            status=row[3],
            audience_size=row[4],
            sent=row[5],
            opened=row[6],
            replied=row[7],
            open_rate=float(row[8] or 0),
            reply_rate=float(row[9] or 0),
        ))
    return campaigns


@router.post("/webhooks/sendgrid", status_code=200)
async def sendgrid_webhook(request: Request, db: Session = Depends(get_db)):
    """
    Receive SendGrid event webhooks.
    NOTE: The primary webhook endpoint is the Supabase Edge Function.
    This FastAPI endpoint serves as an alternative/fallback for direct
    SendGrid webhook posting (e.g., if not using Supabase edge functions).
    """
    try:
        events = await request.json()
        if not isinstance(events, list) or len(events) == 0:
            return {"processed": 0, "errors": 0}

        valid_events = {
            "processed", "delivered", "open", "click", "bounce",
            "dropped", "spamreport", "unsubscribe", "deferred",
        }

        processed = 0
        errors = 0

        for event in events:
            evt_type = event.get("event", "")
            if evt_type not in valid_events:
                errors += 1
                continue

            sg_msg_id = event.get("sg_message_id", "")
            email_addr = event.get("email", "")
            ts = event.get("timestamp", 0)
            user_id = event.get("user_id", "")
            campaign_id = event.get("campaign_id") or None
            template_id = event.get("template_db_id") or None

            try:
                db.execute(
                    text("""
                        INSERT INTO email_events (sg_event_id, sg_message_id, event_type,
                            email, timestamp, campaign_id, template_id, user_id,
                            url, user_agent, ip, reason, tls, scope, raw_event)
                        VALUES (:eid, :mid, :etype, :email, :ts, :cid, :tid, :uid,
                            :url, :ua, :ip, :reason, :tls, :scope, :raw)
                    """),
                    {
                        "eid": event.get("sg_event_id", ""),
                        "mid": sg_msg_id,
                        "etype": evt_type,
                        "email": email_addr,
                        "ts": datetime.utcfromtimestamp(ts) if ts else datetime.utcnow(),
                        "cid": campaign_id,
                        "tid": template_id,
                        "uid": user_id or None,
                        "url": event.get("url", ""),
                        "ua": event.get("useragent", ""),
                        "ip": event.get("ip", ""),
                        "reason": event.get("reason", ""),
                        "tls": event.get("tls", True),
                        "scope": event.get("scope", ""),
                        "raw": json.dumps(event),
                    },
                )

                # Update email_sends status
                if evt_type in ("delivered", "bounce", "dropped"):
                    status_map = {"delivered": "sent", "bounce": "bounced", "dropped": "failed"}
                    db.execute(
                        text("UPDATE email_sends SET status = :st WHERE sg_message_id = :mid"),
                        {"st": status_map.get(evt_type, "sent"), "mid": sg_msg_id},
                    )

                # Add to suppression list
                if evt_type in ("unsubscribe", "spamreport", "bounce") and user_id:
                    reason_map = {"unsubscribe": "unsubscribe", "spamreport": "spam_report", "bounce": "bounce"}
                    db.execute(
                        text("""
                            INSERT INTO email_suppressions (user_id, email, reason, source)
                            VALUES (:uid, :email, :reason, 'webhook')
                            ON CONFLICT (user_id, email, reason) DO NOTHING
                        """),
                        {"uid": user_id, "email": email_addr, "reason": reason_map.get(evt_type, "manual")},
                    )

                db.commit()
                processed += 1

            except Exception as e:
                logger.error(f"Webhook event insert error: {e}")
                db.rollback()
                errors += 1

        return {"processed": processed, "errors": errors}

    except Exception as e:
        logger.error(f"Webhook processing error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


def _update_campaign_sent(db: Session, campaign_id: str, count: int = 1):
    """Increment campaign sent count and recalculate rates."""
    try:
        db.execute(
            text("""
                UPDATE campaigns
                SET sent = sent + :cnt,
                    open_rate = CASE WHEN sent + :cnt > 0 THEN ROUND((opened::numeric / (sent + :cnt)) * 100, 1) ELSE 0 END,
                    reply_rate = CASE WHEN sent + :cnt > 0 THEN ROUND((replied::numeric / (sent + :cnt)) * 100, 1) ELSE 0 END
                WHERE id = :cid
            """),
            {"cnt": count, "cid": campaign_id},
        )
        db.commit()
    except Exception as e:
        logger.error(f"Campaign update error: {e}")
        db.rollback()
