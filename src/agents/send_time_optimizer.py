"""
Send-Time Optimization Engine
Predicts optimal send times using historical engagement data.
"""

import math
import logging
from typing import Dict, Any, List, Optional
from collections import defaultdict

logger = logging.getLogger(__name__)

# Default engagement patterns by hour (0-23 UTC) derived from industry benchmarks
DEFAULT_HOURLY_WEIGHTS = {
    6: 0.3, 7: 0.5, 8: 0.8, 9: 1.0, 10: 0.95,
    11: 0.85, 12: 0.6, 13: 0.7, 14: 0.9, 15: 0.85,
    16: 0.7, 17: 0.5, 18: 0.3, 19: 0.2, 20: 0.15,
    21: 0.1, 22: 0.05, 23: 0.03, 0: 0.02, 1: 0.01,
    2: 0.01, 3: 0.01, 4: 0.02, 5: 0.1,
}

DEFAULT_DAY_WEIGHTS = {
    "monday": 0.9, "tuesday": 1.0, "wednesday": 0.95,
    "thursday": 0.85, "friday": 0.6, "saturday": 0.15, "sunday": 0.1,
}

INDUSTRY_ADJUSTMENTS = {
    "saas": {"peak_hours": [9, 10, 11, 14], "peak_days": ["tuesday", "wednesday", "thursday"]},
    "finance": {"peak_hours": [8, 9, 10, 13], "peak_days": ["tuesday", "wednesday"]},
    "healthcare": {"peak_hours": [9, 10, 11, 14, 15], "peak_days": ["tuesday", "wednesday", "thursday"]},
    "retail": {"peak_hours": [10, 11, 14, 15, 16], "peak_days": ["tuesday", "thursday", "friday"]},
    "technology": {"peak_hours": [9, 10, 11, 14], "peak_days": ["tuesday", "wednesday", "thursday"]},
    "manufacturing": {"peak_hours": [8, 9, 10, 13], "peak_days": ["tuesday", "wednesday", "thursday"]},
}


def predict_send_time(
    industry: str = "",
    company_size: str = "",
    timezone: str = "UTC",
    historical_opens: int = 0,
    historical_clicks: int = 0,
    historical_replies: int = 0,
    historical_data: List[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Predict the best send time for a lead/segment.

    Uses a weighted combination of:
    1. Historical engagement data (if available)
    2. Industry-specific patterns
    3. Company-size adjustments
    4. Global benchmark fallback

    Returns:
        Dict with best_send_time, best_send_day, confidence, and model_data.
    """
    hourly_scores = dict(DEFAULT_HOURLY_WEIGHTS)
    day_scores = dict(DEFAULT_DAY_WEIGHTS)

    # Apply industry adjustments
    industry_key = industry.lower() if industry else ""
    industry_config = INDUSTRY_ADJUSTMENTS.get(industry_key, {})
    if industry_config:
        for hour in industry_config.get("peak_hours", []):
            hourly_scores[hour] = hourly_scores.get(hour, 0.5) * 1.3
        for day in industry_config.get("peak_days", []):
            day_scores[day] = day_scores.get(day, 0.5) * 1.2

    # Company size adjustments
    size = company_size.lower() if company_size else ""
    if size in ("1-10", "11-50"):
        # Small companies: earlier engagement
        for h in [7, 8, 9]:
            hourly_scores[h] = hourly_scores.get(h, 0.5) * 1.2
    elif size in ("201-1000", "1000+"):
        # Large enterprises: mid-day engagement
        for h in [10, 11, 14, 15]:
            hourly_scores[h] = hourly_scores.get(h, 0.5) * 1.15

    # Learn from historical data if available
    confidence = 50.0  # baseline confidence
    if historical_data and len(historical_data) >= 10:
        hour_engagement = defaultdict(float)
        day_engagement = defaultdict(float)
        total_weight = 0

        for event in historical_data:
            event_hour = event.get("hour", 0)
            event_day = event.get("day_of_week", "monday").lower()
            event_type = event.get("event_type", "open")
            weight = {"open": 1, "click": 2, "reply": 3}.get(event_type, 1)

            hour_engagement[event_hour] += weight
            day_engagement[event_day] += weight
            total_weight += weight

        if total_weight > 0:
            # Blend historical with defaults (historical weight increases with data volume)
            hist_weight = min(len(historical_data) / 100, 0.7)
            default_weight = 1 - hist_weight

            for h in range(24):
                hist_score = hour_engagement.get(h, 0) / total_weight * 10
                hourly_scores[h] = hourly_scores.get(h, 0) * default_weight + hist_score * hist_weight

            for day in day_scores:
                hist_score = day_engagement.get(day, 0) / total_weight * 2
                day_scores[day] = day_scores.get(day, 0) * default_weight + hist_score * hist_weight

            confidence = min(50 + len(historical_data) * 0.5, 97)

    # Boost confidence based on volume of historical events
    if historical_opens > 50:
        confidence = min(confidence + 5, 97)
    if historical_replies > 10:
        confidence = min(confidence + 8, 97)

    # Find best hour and day
    best_hour = max(hourly_scores, key=hourly_scores.get)
    best_day = max(day_scores, key=day_scores.get)

    # Format time
    best_send_time = f"{best_hour:02d}:00"
    if best_hour < 10:
        best_send_time = f"0{best_hour}:00"

    return {
        "best_send_time": best_send_time,
        "best_send_day": best_day,
        "confidence": round(confidence, 1),
        "hourly_distribution": {str(k): round(v, 3) for k, v in sorted(hourly_scores.items())},
        "day_distribution": {k: round(v, 3) for k, v in day_scores.items()},
        "model_data": {
            "industry": industry,
            "company_size": company_size,
            "timezone": timezone,
            "historical_opens": historical_opens,
            "historical_clicks": historical_clicks,
            "historical_replies": historical_replies,
            "data_points_used": len(historical_data) if historical_data else 0,
        },
    }
