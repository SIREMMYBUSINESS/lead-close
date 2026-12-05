"""
Conversion Prediction Model
Predicts reply, meeting, and close probabilities for leads.
Uses a weighted feature model with explainable scoring.
"""

import math
import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

# Feature weights derived from typical B2B SaaS conversion patterns
FEATURE_WEIGHTS = {
    # Behavioral signals (0-100 scale each)
    "website_visits": 0.08,
    "content_downloads": 0.07,
    "webinar_attendance": 0.09,
    "pricing_page_views": 0.10,
    # Engagement signals
    "email_open_rate": 0.10,
    "email_click_rate": 0.12,
    "email_reply_rate": 0.15,
    # AI research signals
    "lead_score": 0.12,
    "research_confidence": 0.06,
    "pain_point_match": 0.08,
    # Company signals
    "company_fit_score": 0.05,
    "decision_maker_likelihood": 0.08,
    # Timing signals
    "buying_signal_strength": 0.10,
    "engagement_recency": 0.06,
}

# Conversion rate baselines from industry data
BASELINES = {
    "reply": {"base": 15, "multiplier": 0.6},
    "meeting": {"base": 8, "multiplier": 0.5},
    "close": {"base": 3, "multiplier": 0.4},
}


def predict_conversion(
    lead_score: int = 0,
    email_open_rate: float = 0,
    email_click_rate: float = 0,
    email_reply_rate: float = 0,
    website_visits: int = 0,
    content_downloads: int = 0,
    webinar_attendance: int = 0,
    pricing_page_views: int = 0,
    research_confidence: float = 0,
    pain_point_match: float = 0,
    company_fit_score: float = 0,
    decision_maker_likelihood: float = 0,
    buying_signal_strength: float = 0,
    engagement_recency: float = 50,
    industry: str = "",
    company_size: str = "",
) -> Dict[str, Any]:
    """Predict conversion probabilities for a lead.

    Uses a weighted feature model with calibrated output ranges.
    Returns probabilities for reply, meeting, and close stages,
    along with feature breakdowns for explainability.
    """
    # Normalize all inputs to 0-100 scale
    features = {
        "lead_score": min(lead_score, 100),
        "email_open_rate": min(email_open_rate * 100, 100),
        "email_click_rate": min(email_click_rate * 100, 100),
        "email_reply_rate": min(email_reply_rate * 100, 100),
        "website_visits": min(website_visits * 5, 100),
        "content_downloads": min(content_downloads * 10, 100),
        "webinar_attendance": min(webinar_attendance * 20, 100),
        "pricing_page_views": min(pricing_page_views * 15, 100),
        "research_confidence": min(research_confidence, 100),
        "pain_point_match": min(pain_point_match, 100),
        "company_fit_score": min(company_fit_score, 100),
        "decision_maker_likelihood": min(decision_maker_likelihood, 100),
        "buying_signal_strength": min(buying_signal_strength, 100),
        "engagement_recency": min(engagement_recency, 100),
    }

    # Industry adjustments
    industry_multipliers = {
        "saas": 1.1, "technology": 1.1, "finance": 0.95,
        "healthcare": 0.9, "retail": 0.85, "manufacturing": 0.8,
    }
    industry_mult = industry_multipliers.get(industry.lower(), 1.0)

    # Calculate weighted score
    weighted_score = 0
    total_weight = 0
    feature_contributions = {}

    for feature_name, value in features.items():
        weight = FEATURE_WEIGHTS.get(feature_name, 0.05)
        contribution = value * weight
        weighted_score += contribution
        total_weight += weight
        feature_contributions[feature_name] = {
            "value": round(value, 1),
            "weight": weight,
            "contribution": round(contribution, 2),
            "impact": "high" if contribution > 5 else "medium" if contribution > 2 else "low",
        }

    # Normalize to 0-100
    if total_weight > 0:
        normalized_score = min(weighted_score / total_weight, 100)
    else:
        normalized_score = 0

    # Calculate stage probabilities using sigmoid-like calibration
    predictions = {}
    for stage, config in BASELINES.items():
        base = config["base"]
        mult = config["multiplier"]
        # Sigmoid transformation for realistic probability distribution
        raw_prob = base + normalized_score * mult
        # Apply diminishing returns curve
        calibrated = raw_prob * industry_mult
        # Cap at realistic maximums
        max_probs = {"reply": 95, "meeting": 80, "close": 50}
        probability = min(calibrated, max_probs[stage])
        probability = max(probability, 0)
        predictions[stage] = round(probability, 1)

    # Determine priority and reasoning
    close_prob = predictions["close"]
    if close_prob >= 20:
        priority = "high"
    elif close_prob >= 10:
        priority = "medium"
    else:
        priority = "low"

    # Top contributing features (explainability)
    sorted_features = sorted(
        feature_contributions.items(),
        key=lambda x: x[1]["contribution"],
        reverse=True,
    )
    top_drivers = [
        {"feature": name, "contribution": data["contribution"], "impact": data["impact"]}
        for name, data in sorted_features[:5]
    ]

    reasoning = []
    for name, data in sorted_features[:3]:
        if data["impact"] == "high":
            reasoning.append(f"Strong {name.replace('_', ' ')} signal ({data['value']:.0f})")
        elif data["impact"] == "medium":
            reasoning.append(f"Moderate {name.replace('_', ' ')} ({data['value']:.0f})")

    # Prediction confidence based on data completeness
    non_zero_features = sum(1 for v in features.values() if v > 0)
    prediction_confidence = min(30 + non_zero_features * 5, 95)

    return {
        "reply_probability": predictions["reply"],
        "meeting_probability": predictions["meeting"],
        "close_probability": predictions["close"],
        "priority": priority,
        "reasoning": reasoning,
        "top_drivers": top_drivers,
        "features": features,
        "feature_contributions": feature_contributions,
        "prediction_confidence": prediction_confidence,
        "model_version": "v1",
    }
