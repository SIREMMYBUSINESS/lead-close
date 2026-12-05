"""
Autonomous A/B Testing Engine
Generates variants, splits traffic, measures results, determines winners.
Uses statistical significance (two-proportion z-test) for decision-making.
"""

import math
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime

from .ai_prompts import get_prompt
from .langgraph_email_workflow import _call_llm, _parse_json

logger = logging.getLogger(__name__)


def _two_proportion_z_test(
    successes_a: int, total_a: int,
    successes_b: int, total_b: int,
) -> Dict[str, float]:
    """Two-proportion z-test for A/B test significance."""
    if total_a == 0 or total_b == 0:
        return {"z_score": 0, "p_value": 1.0, "significant": False, "confidence": 0}

    p_a = successes_a / total_a
    p_b = successes_b / total_b
    p_pool = (successes_a + successes_b) / (total_a + total_b)

    if p_pool == 0 or p_pool == 1:
        return {"z_score": 0, "p_value": 1.0, "significant": False, "confidence": 0}

    se = math.sqrt(p_pool * (1 - p_pool) * (1 / total_a + 1 / total_b))
    if se == 0:
        return {"z_score": 0, "p_value": 1.0, "significant": False, "confidence": 0}

    z = (p_a - p_b) / se
    # Approximate p-value from z (two-tailed)
    abs_z = abs(z)
    if abs_z >= 2.576:
        p_value = 0.01
    elif abs_z >= 1.96:
        p_value = 0.05
    elif abs_z >= 1.645:
        p_value = 0.10
    else:
        p_value = 0.20

    confidence = (1 - p_value) * 100
    significant = confidence >= 95.0

    return {
        "z_score": round(z, 3),
        "p_value": round(p_value, 4),
        "significant": significant,
        "confidence": round(confidence, 1),
    }


def evaluate_ab_test(
    variants: List[Dict[str, Any]],
    test_metric: str = "open_rate",
    min_sample_size: int = 100,
    confidence_threshold: float = 95.0,
) -> Dict[str, Any]:
    """Evaluate an A/B test and determine the winner.

    Args:
        variants: List of variant dicts with sends, opens, clicks, replies, conversions
        test_metric: Which metric to optimize (open_rate, click_rate, reply_rate, conversion_rate)
        min_sample_size: Minimum sends per variant before evaluation
        confidence_threshold: Confidence % required to declare a winner

    Returns:
        Dict with winner info, statistical details, and recommendation.
    """
    if len(variants) < 2:
        return {"status": "insufficient_variants", "winner": None, "details": {}}

    # Check minimum sample size
    for v in variants:
        if v.get("sends", 0) < min_sample_size:
            return {
                "status": "insufficient_sample",
                "winner": None,
                "details": {"min_required": min_sample_size,
                            "current_max": max(v.get("sends", 0) for v in variants)},
            }

    # Calculate rates per variant
    metric_map = {
        "open_rate": ("opens", "sends"),
        "click_rate": ("clicks", "sends"),
        "reply_rate": ("replies", "sends"),
        "conversion_rate": ("conversions", "sends"),
    }
    success_key, total_key = metric_map.get(test_metric, ("opens", "sends"))

    for v in variants:
        total = v.get(total_key, 0)
        successes = v.get(success_key, 0)
        v["calculated_rate"] = (successes / total * 100) if total > 0 else 0

    # Sort by calculated_rate descending
    ranked = sorted(variants, key=lambda x: x["calculated_rate"], reverse=True)
    best = ranked[0]
    runner_up = ranked[1]

    # Run z-test between best and runner-up
    stat = _two_proportion_z_test(
        best.get(success_key, 0), best.get(total_key, 0),
        runner_up.get(success_key, 0), runner_up.get(total_key, 0),
    )

    result = {
        "status": "winner_determined" if stat["significant"] else "continue_testing",
        "winner": best.get("variant_label", "A") if stat["significant"] else None,
        "confidence": stat["confidence"],
        "test_metric": test_metric,
        "variants_ranked": [
            {
                "variant_label": v.get("variant_label", "?"),
                "calculated_rate": round(v["calculated_rate"], 2),
                "sends": v.get(total_key, 0),
                "successes": v.get(success_key, 0),
            }
            for v in ranked
        ],
        "statistical_details": stat,
        "recommendation": "promote_winner" if stat["significant"] else "continue_collecting_data",
    }

    return result


def generate_ab_variants(
    base_content: str,
    variant_type: str = "subject",
    lead_name: str = "",
    company: str = "",
    industry: str = "",
    num_variants: int = 2,
) -> List[Dict[str, Any]]:
    """Generate A/B test variants using AI.

    Returns list of variant dicts with variant_label and variant_content.
    """
    system_prompt = (
        f"You are an expert B2B email {variant_type} optimizer. "
        f"Generate {num_variants} distinct variants that test different psychological approaches. "
        f"Each variant should be meaningfully different to produce actionable test results. "
        f"Return valid JSON only, no markdown fences."
    )

    user_prompt = (
        f"Generate {num_variants} {variant_type} variants for A/B testing:\n"
        f"Base content: {base_content}\n"
        f"Lead: {lead_name} at {company}\n"
        f"Industry: {industry}\n\n"
        f"Return JSON array: [{{\"variant_label\": \"A\", \"variant_content\": {{\"text\": \"...\"}}, "
        f"\"approach\": \"curiosity|benefit|urgency|question|social_proof\"}}]"
    )

    result = _call_llm(system_prompt, user_prompt)
    parsed = _parse_json(result)

    if isinstance(parsed, dict) and "variant_label" in parsed:
        variants = [parsed]
    elif isinstance(parsed, list):
        variants = parsed
    else:
        variants = _fallback_variants(base_content, variant_type, num_variants)

    # Ensure we have the right number of variants
    labels = "ABCDEFGH"
    for i, v in enumerate(variants):
        v.setdefault("variant_label", labels[i] if i < len(labels) else str(i))
        v.setdefault("variant_type", variant_type)
        v.setdefault("approach", "variant")

    return variants[:num_variants]


def _fallback_variants(base_content: str, variant_type: str, num: int) -> List[Dict[str, Any]]:
    """Fallback variants when LLM is unavailable."""
    templates = [
        {"variant_label": "A", "variant_content": {"text": base_content}, "approach": "control"},
        {"variant_label": "B", "variant_content": {"text": f"Quick question about your growth"}, "approach": "curiosity"},
        {"variant_label": "C", "variant_content": {"text": f"How you could reduce costs by 40%"}, "approach": "benefit"},
        {"variant_label": "D", "variant_content": {"text": f"Thoughts on scaling outbound?"}, "approach": "question"},
    ]
    return templates[:num]


def auto_promote_winner(
    test_id: str,
    winner_label: str,
    winner_content: Dict[str, Any],
) -> Dict[str, Any]:
    """Promote the winning variant and archive losers.

    Returns the promotion action record for logging.
    """
    return {
        "optimization_type": "ab_test_winner",
        "entity_type": "ab_test",
        "entity_id": test_id,
        "after_state": {
            "winner": winner_label,
            "winner_content": winner_content,
            "promoted_at": datetime.utcnow().isoformat(),
        },
        "applied_automatically": True,
        "reasoning": f"Variant {winner_label} achieved statistically significant improvement",
    }
