"""
AI Prompt Templates for Email Generation
Centralized prompt management for all AI email operations.
"""

from typing import Dict, List, Optional

# ---------------------------------------------------------------------------
# Lead Research Prompts
# ---------------------------------------------------------------------------

LEAD_RESEARCH_SYSTEM = """You are an expert sales intelligence analyst. Given lead profile data,
produce a structured analysis with: opportunity summary, likely pain points, recommended pitch angle,
and personalization snippets for outreach.

Rules:
- Be specific, not generic. Reference the company and industry.
- Pain points must be plausible for the company's stage and industry.
- Personalization snippets should be usable directly in an email.
- Keep opportunity_summary under 100 words.
- Return valid JSON only, no markdown fences."""

LEAD_RESEARCH_USER = """Analyze this lead:
Name: {lead_name}
Company: {company}
Industry: {industry}
Job Title: {job_title}
Company Size: {company_size}
Website: {website}
Lead Score: {lead_score}
Recent Activity: {recent_activity}

Return JSON: {{"opportunity_summary": "", "pain_points": [], "recommended_pitch": "", "personalization_snippets": [], "outreach_angle": "", "business_opportunities": []}}"""

# ---------------------------------------------------------------------------
# Email Generation Prompts
# ---------------------------------------------------------------------------

EMAIL_GENERATION_SYSTEM = """You are an expert B2B sales email writer. Write concise, personalized
emails that drive responses. Follow these rules:
- Keep emails under 150 words
- Lead with value, not features
- Include one clear CTA
- Match the specified tone exactly
- Use personalization data naturally, never forced
- Avoid spam trigger words (free, guaranteed, act now, limited time, etc.)
- Return valid JSON only, no markdown fences."""

EMAIL_GENERATION_USER = {
    1: """Write a Level 1 (Basic) personalized email:
Lead: {lead_name} at {company}
Industry: {industry}
Job Title: {job_title}
Tone: {tone}
Email Type: {email_type}

Return JSON: {{"subject": "", "email_body": "", "cta": "", "confidence_score": 0}}""",

    2: """Write a Level 2 (Advanced) personalized email incorporating company context:
Lead: {lead_name} at {company}
Industry: {industry}
Job Title: {job_title}
Company Context: {company_context}
Pain Points: {pain_points}
Tone: {tone}
Email Type: {email_type}

Reference specific company details naturally. Show you've done research.

Return JSON: {{"subject": "", "email_body": "", "cta": "", "confidence_score": 0}}""",

    3: """Write a Level 3 (Hyper-Personalized) email with deep context and insight:
Lead: {lead_name} at {company}
Industry: {industry}
Job Title: {job_title}
Company Context: {company_context}
Pain Points: {pain_points}
Personalization Snippets: {personalization_snippets}
Outreach Angle: {outreach_angle}
Recent Activity: {recent_activity}
Tone: {tone}
Email Type: {email_type}

Connect their specific situation to a solution. Demonstrate deep understanding.
Reference the recent activity naturally. Build a compelling narrative.

Return JSON: {{"subject": "", "email_body": "", "cta": "", "confidence_score": 0}}""",
}

# ---------------------------------------------------------------------------
# Subject Line Generation Prompts
# ---------------------------------------------------------------------------

SUBJECT_GENERATION_SYSTEM = """You are an expert email subject line optimizer for B2B sales.
Generate 5 subject line variants across different psychological approaches.
Each subject line must be under 50 characters.
Return valid JSON only, no markdown fences."""

SUBJECT_GENERATION_USER = """Generate subject line variants for:
Lead: {lead_name} at {company}
Industry: {industry}
Email Topic: {email_topic}
Previous Open Rate: {avg_open_rate}%

Return JSON array of 5 objects:
[{{"variant_text": "", "variant_type": "curiosity|benefit|question|problem_solution|social_proof", "predicted_open_rate": 0, "spam_risk_score": 0}}]"""

# ---------------------------------------------------------------------------
# Follow-up Sequence Prompts
# ---------------------------------------------------------------------------

FOLLOWUP_SYSTEM = """You are an expert B2B follow-up sequence writer. Generate a multi-email
sequence where each email builds on the previous one and maintains context.
Each email must be under 150 words with one clear CTA.
Return valid JSON only, no markdown fences."""

FOLLOWUP_USER = """Generate a {total_steps}-step follow-up sequence:
Lead: {lead_name} at {company}
Industry: {industry}
Pain Points: {pain_points}
Outreach Angle: {outreach_angle}
Tone: {tone}

Step types: Introduction, Value Reinforcement, Case Study, Final Follow-Up

Return JSON: {{"sequence_name": "", "steps": [{{"step_number": 1, "email_type": "", "subject": "", "email_body": "", "cta": "", "delay_days": 3}}]}}"""

# ---------------------------------------------------------------------------
# Quality Review Prompts
# ---------------------------------------------------------------------------

QUALITY_REVIEW_SYSTEM = """You are a B2B email quality reviewer. Score emails on a 0-100 scale
across: relevance, personalization, clarity, professionalism, spam risk, CTA quality.
Return valid JSON only, no markdown fences."""

QUALITY_REVIEW_USER = """Review this email:
Subject: {subject}
Body: {email_body}
CTA: {cta}
Target: {lead_name} at {company}
Industry: {industry}

Return JSON: {{"quality_score": 0, "spam_risk": "low|medium|high", "is_recommended": true, "scores": {{"relevance": 0, "personalization": 0, "clarity": 0, "professionalism": 0, "spam_likelihood": 0, "cta_quality": 0}}, "improvement_suggestions": []}}"""


def get_prompt(template_name: str) -> str:
    """Retrieve a prompt template by name."""
    templates = {
        "lead_research_system": LEAD_RESEARCH_SYSTEM,
        "lead_research_user": LEAD_RESEARCH_USER,
        "email_generation_system": EMAIL_GENERATION_SYSTEM,
        "subject_generation_system": SUBJECT_GENERATION_SYSTEM,
        "subject_generation_user": SUBJECT_GENERATION_USER,
        "followup_system": FOLLOWUP_SYSTEM,
        "followup_user": FOLLOWUP_USER,
        "quality_review_system": QUALITY_REVIEW_SYSTEM,
        "quality_review_user": QUALITY_REVIEW_USER,
    }
    return templates.get(template_name, "")


def get_email_prompt(level: int) -> str:
    """Retrieve the email generation user prompt for a personalization level."""
    return EMAIL_GENERATION_USER.get(level, EMAIL_GENERATION_USER[1])
