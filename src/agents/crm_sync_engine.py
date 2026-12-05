"""
CRM Bidirectional Sync Engine
Syncs leads, activities, and deal updates between LeadCloseAI and
Salesforce/HubSpot. Handles field mapping, conflict resolution,
and incremental sync with audit logging.
"""

import os
import json
import logging
import time
from typing import Dict, Any, List, Optional

from .nim_microservices import nim_chat

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Field Mapping Tables
# ---------------------------------------------------------------------------

SALESFORCE_FIELD_MAP = {
    "lead_name": "Name",
    "lead_email": "Email",
    "company": "Company",
    "industry": "Industry__c",
    "job_title": "Title",
    "lead_score": "Lead_Score__c",
    "phone": "Phone",
    "website": "Website",
    "status": "Status",
    "source": "LeadSource",
}

HUBSPOT_FIELD_MAP = {
    "lead_name": "firstname",
    "lead_email": "email",
    "company": "company",
    "industry": "industry",
    "job_title": "jobtitle",
    "lead_score": "hs_lead_score",
    "phone": "phone",
    "website": "website",
    "status": "lifecyclestage",
    "source": "hs_lead_source",
}

# Reverse mappings for CRM -> LeadCloseAI
SALESFORCE_REVERSE_MAP = {v: k for k, v in SALESFORCE_FIELD_MAP.items()}
HUBSPOT_REVERSE_MAP = {v: k for k, v in HUBSPOT_FIELD_MAP.items()}


# ---------------------------------------------------------------------------
# Salesforce client access (lazy; only authenticates when credentials exist)
# ---------------------------------------------------------------------------

_sf_client: Optional[Any] = None


def _get_salesforce_client() -> Optional[Any]:
    """Return a SalesforceAPI instance, or None when credentials are not configured."""
    global _sf_client
    if _sf_client is not None:
        return _sf_client

    client_id = os.getenv("SALESFORCE_CLIENT_ID", "")
    client_secret = os.getenv("SALESFORCE_CLIENT_SECRET", "")
    username = os.getenv("SALESFORCE_USERNAME", "")
    password = os.getenv("SALESFORCE_PASSWORD", "")
    security_token = os.getenv("SALESFORCE_SECURITY_TOKEN", "")
    if not all([client_id, client_secret, username, password, security_token]):
        logger.warning("Salesforce credentials not configured; CRM sync will fail explicitly.")
        return None

    try:
        from ..ml.utils.config import get_config
        from ..integrations.salesforce_api import SalesforceAPI
        config = get_config()
        _sf_client = SalesforceAPI(config)
        return _sf_client
    except Exception as e:
        logger.error(f"Failed to initialize Salesforce client: {e}")
        return None


def reset_salesforce_client() -> None:
    """Drop the cached Salesforce client (e.g. after credential changes)."""
    global _sf_client
    _sf_client = None


# ---------------------------------------------------------------------------
# Sync Operations
# ---------------------------------------------------------------------------

def sync_lead_to_crm(
    lead_data: Dict[str, Any],
    crm_type: str = "salesforce",
    operation: str = "upsert",
) -> Dict[str, Any]:
    """Sync a lead from LeadCloseAI to CRM.

    Args:
        lead_data: Lead data dict with LeadCloseAI field names
        crm_type: "salesforce" or "hubspot"
        operation: "create", "update", or "upsert"

    Returns:
        Dict with sync status, crm_id, fields_synced, errors
    """
    start = time.time()

    if crm_type == "salesforce":
        return _sync_to_salesforce(lead_data, operation, start)
    elif crm_type == "hubspot":
        return _sync_to_hubspot(lead_data, operation, start)
    else:
        return {
            "status": "error",
            "error": f"Unsupported CRM type: {crm_type}",
            "latency_ms": int((time.time() - start) * 1000),
        }


def sync_crm_to_leadclose(
    crm_data: Dict[str, Any],
    crm_type: str = "salesforce",
) -> Dict[str, Any]:
    """Sync data from CRM back to LeadCloseAI.

    Args:
        crm_data: Raw CRM data with CRM field names
        crm_type: "salesforce" or "hubspot"

    Returns:
        Dict with mapped leadclose fields and sync status
    """
    if crm_type == "salesforce":
        field_map = SALESFORCE_REVERSE_MAP
    elif crm_type == "hubspot":
        field_map = HUBSPOT_REVERSE_MAP
    else:
        return {"status": "error", "error": f"Unsupported CRM: {crm_type}"}

    mapped = {}
    for crm_field, value in crm_data.items():
        lc_field = field_map.get(crm_field)
        if lc_field and value is not None:
            mapped[lc_field] = value

    # Add unmapped fields for reference
    mapped["_unmapped"] = {
        k: v for k, v in crm_data.items() if k not in field_map and v is not None
    }

    return {
        "status": "success",
        "mapped_fields": mapped,
        "fields_count": len(mapped) - 1,  # exclude _unmapped
        "unmapped_count": len(mapped.get("_unmapped", {})),
    }


def sync_activity_to_crm(
    activity_type: str,
    activity_data: Dict[str, Any],
    crm_type: str = "salesforce",
    crm_lead_id: str = "",
) -> Dict[str, Any]:
    """Sync an activity (email, call, meeting) to CRM as a task/event.

    Args:
        activity_type: "email", "call", "meeting", "note"
        activity_data: Activity details
        crm_type: CRM type
        crm_lead_id: CRM lead/contact ID to associate

    Returns:
        Dict with sync status
    """
    start = time.time()

    if crm_type == "salesforce":
        client = _get_salesforce_client()
        if client is None:
            return {
                "status": "error",
                "error": "Salesforce credentials not configured (set SALESFORCE_CLIENT_ID, SALESFORCE_CLIENT_SECRET, SALESFORCE_USERNAME, SALESFORCE_PASSWORD, SALESFORCE_SECURITY_TOKEN)",
                "crm_type": "salesforce",
                "latency_ms": int((time.time() - start) * 1000),
            }

        result = client.create_activity({
            "type": "task",
            "subject": _activity_subject(activity_type, activity_data),
            "description": activity_data.get("description", activity_data.get("body", "")),
            "status": "Completed" if activity_data.get("completed") else "Not Started",
            "priority": "Normal",
            "lead_id": crm_lead_id or activity_data.get("crm_lead_id"),
        })

        if result.get("success"):
            return {
                "status": "success",
                "crm_id": result.get("salesforce_id"),
                "crm_type": "salesforce",
                "object_type": "Task",
                "latency_ms": int((time.time() - start) * 1000),
            }
        return {
            "status": "error",
            "error": result.get("error") or "; ".join(result.get("errors", [])) or "Salesforce activity sync failed",
            "crm_type": "salesforce",
        }

    elif crm_type == "hubspot":
        hs_engagement = {
            "engagement": {
                "type": _hubspot_engagement_type(activity_type),
                "timestamp": int(time.time() * 1000),
            },
            "metadata": {
                "body": activity_data.get("description", activity_data.get("body", "")),
            },
        }
        if crm_lead_id:
            hs_engagement["associations"] = {"contactIds": [crm_lead_id]}

        return {
            "status": "error",
            "error": "HubSpot API integration is not implemented yet; use crm_type='salesforce'",
            "crm_type": "hubspot",
            "object_type": "Engagement",
            "mapped_data": hs_engagement,
        }

    return {"status": "error", "error": f"Unsupported CRM: {crm_type}"}


def bulk_sync_leads(
    leads: List[Dict[str, Any]],
    crm_type: str = "salesforce",
) -> Dict[str, Any]:
    """Bulk sync multiple leads to CRM.

    Returns:
        Dict with sync summary: total, succeeded, failed, details
    """
    results = []
    for lead in leads:
        result = sync_lead_to_crm(lead, crm_type, "upsert")
        results.append(result)

    succeeded = sum(1 for r in results if r.get("status") == "success")
    failed = len(results) - succeeded

    return {
        "total": len(leads),
        "succeeded": succeeded,
        "failed": failed,
        "details": results[:10],  # First 10 for reference
    }


def detect_sync_conflicts(
    local_data: Dict[str, Any],
    crm_data: Dict[str, Any],
    crm_type: str = "salesforce",
) -> Dict[str, Any]:
    """Detect field-level conflicts between local and CRM data.

    Uses AI to intelligently resolve conflicts when both sides
    have different values for the same field.
    """
    # Map CRM data to local field names
    mapped_crm = sync_crm_to_leadclose(crm_data, crm_type)
    crm_mapped = mapped_crm.get("mapped_fields", {})

    conflicts = []
    for field, local_val in local_data.items():
        crm_val = crm_mapped.get(field)
        if crm_val is not None and local_val is not None:
            if str(local_val) != str(crm_val):
                conflicts.append({
                    "field": field,
                    "local_value": local_val,
                    "crm_value": crm_val,
                })

    # Use AI to resolve conflicts if any
    resolutions = []
    if conflicts:
        resolutions = _ai_resolve_conflicts(conflicts)

    return {
        "conflict_count": len(conflicts),
        "conflicts": conflicts,
        "resolutions": resolutions,
    }


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _map_lead_to_standard_format(lead_data: Dict[str, Any]) -> Dict[str, Any]:
    """Translate LeadCloseAI lead fields into the standard format SalesforceAPI expects."""
    name = lead_data.get("lead_name", "")
    first_name, _, last_name = name.partition(" ")
    mapped = {
        "first_name": first_name,
        "last_name": last_name or first_name,
        "email": lead_data.get("lead_email"),
        "company": lead_data.get("company"),
        "phone": lead_data.get("phone"),
        "title": lead_data.get("job_title"),
        "industry": lead_data.get("industry"),
        "website": lead_data.get("website"),
        "lead_source": lead_data.get("source"),
        "status": lead_data.get("status"),
    }
    return {k: v for k, v in mapped.items() if v is not None}


def _sync_to_salesforce(lead_data: Dict[str, Any], operation: str, start: float) -> Dict[str, Any]:
    """Map and sync lead to Salesforce via the real API client."""
    client = _get_salesforce_client()
    if client is None:
        return {
            "status": "error",
            "error": "Salesforce credentials not configured (set SALESFORCE_CLIENT_ID, SALESFORCE_CLIENT_SECRET, SALESFORCE_USERNAME, SALESFORCE_PASSWORD, SALESFORCE_SECURITY_TOKEN)",
            "crm_type": "salesforce",
            "operation": operation,
            "latency_ms": int((time.time() - start) * 1000),
        }

    standard_data = _map_lead_to_standard_format(lead_data)
    sf_id = standard_data.pop("salesforce_id", None) or lead_data.get("salesforce_id")

    if operation == "create" or (operation == "upsert" and not sf_id):
        result = client.create_lead(standard_data)
    else:
        result = client.update_lead(sf_id, standard_data)

    if result.get("success"):
        return {
            "status": "success",
            "crm_id": result.get("salesforce_id"),
            "crm_type": "salesforce",
            "operation": operation,
            "fields_synced": len(standard_data),
            "latency_ms": int((time.time() - start) * 1000),
        }
    return {
        "status": "error",
        "error": result.get("error") or "; ".join(result.get("errors", [])) or "Salesforce sync failed",
        "crm_type": "salesforce",
        "operation": operation,
        "latency_ms": int((time.time() - start) * 1000),
    }


def _sync_to_hubspot(lead_data: Dict[str, Any], operation: str, start: float) -> Dict[str, Any]:
    """Map and prepare lead for HubSpot sync.

    HubSpot API access is not yet implemented in this project, so this
    reports an explicit error instead of fabricating a success.
    """
    hs_data = {}
    for lc_field, hs_field in HUBSPOT_FIELD_MAP.items():
        value = lead_data.get(lc_field)
        if value is not None:
            hs_data[hs_field] = value

    return {
        "status": "error",
        "error": "HubSpot API integration is not implemented yet; use crm_type='salesforce'",
        "crm_type": "hubspot",
        "operation": operation,
        "mapped_data": hs_data,
        "latency_ms": int((time.time() - start) * 1000),
    }


def _activity_subject(activity_type: str, data: Dict[str, Any]) -> str:
    subjects = {
        "email": f"Email: {data.get('subject', 'No subject')}",
        "call": f"Call with {data.get('lead_name', 'Contact')}",
        "meeting": f"Meeting: {data.get('topic', 'Discussion')}",
        "note": f"Note: {data.get('title', 'Update')}",
    }
    return subjects.get(activity_type, f"Activity: {activity_type}")


def _hubspot_engagement_type(activity_type: str) -> str:
    return {"email": "EMAIL", "call": "CALL", "meeting": "MEETING", "note": "NOTE"}.get(activity_type, "NOTE")


def _ai_resolve_conflicts(conflicts: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Use AI to resolve field-level sync conflicts."""
    prompt = (
        "You are a data sync conflict resolver for a CRM system. "
        "For each conflict, decide which value to keep (local or crm) "
        "and explain why. Return JSON array of resolutions."
    )

    conflict_text = json.dumps(conflicts[:5])
    user_prompt = f"Conflicts: {conflict_text}\n\nReturn JSON: [{{\"field\": \"\", \"resolution\": \"local|crm\", \"resolved_value\": \"\", \"reason\": \"\"}}]"

    result = nim_chat(
        messages=[
            {"role": "system", "content": prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.2,
        max_tokens=512,
    )

    content = result.get("content", "[]")
    try:
        return json.loads(content)
    except (json.JSONDecodeError, AttributeError):
        # Default: prefer CRM for factual data, local for scores
        resolutions = []
        for c in conflicts:
            field = c.get("field", "")
            prefer = "crm" if field in ("company", "industry", "job_title", "website", "phone") else "local"
            resolutions.append({
                "field": field,
                "resolution": prefer,
                "resolved_value": c.get(f"{prefer}_value", c.get("local_value", "")),
                "reason": f"Default: prefer {prefer} for {field}",
            })
        return resolutions
