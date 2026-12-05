"""
Sprint 6: Autonomous Agent Orchestrator
Master controller that coordinates all AI agents in sequence,
manages agent lifecycle, tracks execution, and handles failures.
"""

import os
import json
import time
import logging
import asyncio
from typing import Dict, Any, List, Optional, Callable
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, asdict

from .langgraph_optimization_workflow import (
    run_full_optimization,
    run_reply_analysis,
    run_conversion_prediction,
    run_send_time_prediction,
    run_ab_evaluation,
)
from .langgraph_email_workflow import run_email_workflow
from .reply_intelligence_agent import classify_reply
from .conversion_predictor import predict_conversion
from .send_time_optimizer import predict_send_time
from .ab_testing_engine import evaluate_ab_test, generate_ab_variants
from .crm_sync_engine import sync_lead_to_crm, sync_activity_to_crm, bulk_sync_leads
from .riva_speech_intelligence import (
    transcribe_segment,
    generate_coaching_recommendation,
    analyze_completed_call,
)
from .nim_microservices import nim_chat, nim_extract_entities

logger = logging.getLogger(__name__)

# Thread pool for parallel agent execution
_executor = ThreadPoolExecutor(max_workers=4)


@dataclass
class AgentExecution:
    """Record of a single agent execution."""
    agent_name: str
    execution_id: str
    status: str  # pending, running, success, failed, timeout
    started_at: str
    completed_at: Optional[str] = None
    duration_ms: Optional[int] = None
    input_data: Optional[Dict[str, Any]] = None
    output_data: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    retry_count: int = 0
    parent_execution_id: Optional[str] = None


@dataclass
class OrchestrationRun:
    """Record of a full orchestration run."""
    run_id: str
    pipeline_type: str
    status: str
    started_at: str
    completed_at: Optional[str] = None
    total_duration_ms: Optional[int] = None
    agent_executions: List[AgentExecution] = None
    final_output: Optional[Dict[str, Any]] = None
    error: Optional[str] = None

    def __post_init__(self):
        if self.agent_executions is None:
            self.agent_executions = []


class AgentOrchestrator:
    """
    Master orchestrator for autonomous agent execution.

    Pipelines:
    - new_lead: Enrich -> Score -> Email Draft -> CRM Sync
    - reply_received: Classify -> Decision -> Follow-up
    - call_completed: Transcribe -> Analyze -> Coaching -> CRM Log
    - optimization_cycle: Conversion Pred -> Send Time -> A/B Eval
    """

    def __init__(self, db_connection=None, redis_client=None):
        self.db = db_connection
        self.redis = redis_client
        self._active_runs: Dict[str, OrchestrationRun] = {}
        self._agent_registry: Dict[str, Callable] = {
            "enrich_lead": self._run_enrich_lead,
            "score_lead": self._run_score_lead,
            "draft_email": self._run_draft_email,
            "sync_crm": self._run_sync_crm,
            "classify_reply": self._run_classify_reply,
            "predict_conversion": self._run_predict_conversion,
            "predict_send_time": self._run_predict_send_time,
            "evaluate_ab_test": self._run_evaluate_ab_test,
            "transcribe_call": self._run_transcribe_call,
            "coaching_recs": self._run_coaching_recs,
            "analyze_call": self._run_analyze_call,
            "full_optimization": self._run_full_optimization,
        }

    # -------------------------------------------------------------------------
    # Pipeline entry points
    # -------------------------------------------------------------------------

    async def run_new_lead_pipeline(
        self,
        lead_data: Dict[str, Any],
        priority: str = "normal",
    ) -> OrchestrationRun:
        """
        Execute the full new lead pipeline:
        Enrich -> Score -> Email Draft -> CRM Sync
        """
        run_id = f"new_lead_{int(time.time() * 1000)}"
        run = OrchestrationRun(
            run_id=run_id,
            pipeline_type="new_lead",
            status="running",
            started_at=datetime.utcnow().isoformat(),
        )
        self._active_runs[run_id] = run

        try:
            # Step 1: Enrich lead
            enrich_exec = await self._execute_agent(
                "enrich_lead", lead_data, run_id
            )
            run.agent_executions.append(enrich_exec)
            if enrich_exec.status == "failed":
                raise Exception(f"Enrich lead failed: {enrich_exec.error}")

            enriched_data = enrich_exec.output_data or {}
            lead_data = {**lead_data, **enriched_data}

            # Step 2: Score lead
            score_exec = await self._execute_agent(
                "score_lead", lead_data, run_id
            )
            run.agent_executions.append(score_exec)
            if score_exec.status == "success":
                lead_data["lead_score"] = score_exec.output_data.get("score", 50)

            # Step 3: Draft email (if score >= 40)
            if lead_data.get("lead_score", 0) >= 40:
                draft_exec = await self._execute_agent(
                    "draft_email", lead_data, run_id
                )
                run.agent_executions.append(draft_exec)
                if draft_exec.status == "success":
                    lead_data["generated_email"] = draft_exec.output_data

            # Step 4: Sync to CRM
            if lead_data.get("crm_type"):
                sync_exec = await self._execute_agent(
                    "sync_crm", lead_data, run_id
                )
                run.agent_executions.append(sync_exec)
                lead_data["crm_sync_result"] = sync_exec.output_data

            run.status = "success"
            run.final_output = lead_data

        except Exception as e:
            run.status = "failed"
            run.error = str(e)
            logger.error(f"Pipeline {run_id} failed: {e}")

        finally:
            run.completed_at = datetime.utcnow().isoformat()
            run.total_duration_ms = int(
                (datetime.fromisoformat(run.completed_at) -
                 datetime.fromisoformat(run.started_at)).total_seconds() * 1000
            )
            await self._persist_run(run)

        return run

    async def run_reply_pipeline(
        self,
        lead_data: Dict[str, Any],
        reply_text: str,
    ) -> OrchestrationRun:
        """
        Execute the reply processing pipeline:
        Classify Reply -> Predict Conversion -> Decision
        """
        run_id = f"reply_{int(time.time() * 1000)}"
        run = OrchestrationRun(
            run_id=run_id,
            pipeline_type="reply_processing",
            status="running",
            started_at=datetime.utcnow().isoformat(),
        )
        self._active_runs[run_id] = run

        input_data = {**lead_data, "reply_text": reply_text}

        try:
            # Step 1: Classify reply
            classify_exec = await self._execute_agent(
                "classify_reply", input_data, run_id
            )
            run.agent_executions.append(classify_exec)
            reply_analysis = classify_exec.output_data or {}

            # Step 2: Predict conversion
            conv_exec = await self._execute_agent(
                "predict_conversion", {**lead_data, **reply_analysis}, run_id
            )
            run.agent_executions.append(conv_exec)

            # Step 3: Determine action based on intent
            intent = reply_analysis.get("intent", "other")
            decision = self._make_reply_decision(intent, reply_analysis, conv_exec.output_data)

            run.final_output = {
                "reply_analysis": reply_analysis,
                "conversion_prediction": conv_exec.output_data,
                "decision": decision,
            }
            run.status = "success"

        except Exception as e:
            run.status = "failed"
            run.error = str(e)

        finally:
            run.completed_at = datetime.utcnow().isoformat()
            run.total_duration_ms = int(
                (datetime.fromisoformat(run.completed_at) -
                 datetime.fromisoformat(run.started_at)).total_seconds() * 1000
            )
            await self._persist_run(run)

        return run

    async def run_call_analysis_pipeline(
        self,
        call_data: Dict[str, Any],
        transcript: List[Dict[str, str]],
    ) -> OrchestrationRun:
        """
        Execute the call analysis pipeline:
        Transcribe (if raw audio) -> Analyze -> Coaching Recs -> CRM Log
        """
        run_id = f"call_{int(time.time() * 1000)}"
        run = OrchestrationRun(
            run_id=run_id,
            pipeline_type="call_analysis",
            status="running",
            started_at=datetime.utcnow().isoformat(),
        )
        self._active_runs[run_id] = run

        call_data["transcript"] = transcript

        try:
            # Step 1: Analyze call
            analyze_exec = await self._execute_agent(
                "analyze_call", call_data, run_id
            )
            run.agent_executions.append(analyze_exec)
            call_analysis = analyze_exec.output_data or {}

            # Step 2: Generate coaching recommendations
            coaching_exec = await self._execute_agent(
                "coaching_recs", {**call_data, "call_analysis": call_analysis}, run_id
            )
            run.agent_executions.append(coaching_exec)

            # Step 3: Sync to CRM if configured
            if call_data.get("crm_lead_id"):
                sync_exec = await self._execute_agent(
                    "sync_crm", {**call_data, "activity_type": "call"}, run_id
                )
                run.agent_executions.append(sync_exec)

            run.final_output = {
                "call_analysis": call_analysis,
                "coaching_recommendations": coaching_exec.output_data,
            }
            run.status = "success"

        except Exception as e:
            run.status = "failed"
            run.error = str(e)

        finally:
            run.completed_at = datetime.utcnow().isoformat()
            run.total_duration_ms = int(
                (datetime.fromisoformat(run.completed_at) -
                 datetime.fromisoformat(run.started_at)).total_seconds() * 1000
            )
            await self._persist_run(run)

        return run

    async def run_optimization_cycle(
        self,
        leads: List[Dict[str, Any]],
        ab_test_variants: Optional[List[Dict]] = None,
    ) -> OrchestrationRun:
        """
        Execute the periodic optimization cycle:
        For each lead: Conversion -> Send Time -> Update Score
        Then: A/B Evaluation (if variants provided)
        """
        run_id = f"opt_cycle_{int(time.time() * 1000)}"
        run = OrchestrationRun(
            run_id=run_id,
            pipeline_type="optimization_cycle",
            status="running",
            started_at=datetime.utcnow().isoformat(),
        )
        self._active_runs[run_id] = run

        optimization_results = []

        try:
            # Process leads in parallel batches
            batch_size = 5
            for i in range(0, len(leads), batch_size):
                batch = leads[i:i + batch_size]
                batch_tasks = [
                    self._execute_agent(
                        "full_optimization", lead, run_id
                    )
                    for lead in batch
                ]
                batch_results = await asyncio.gather(*batch_tasks, return_exceptions=True)

                for j, result in enumerate(batch_results):
                    if isinstance(result, Exception):
                        logger.error(f"Optimization failed for lead {batch[j].get('id')}: {result}")
                    else:
                        run.agent_executions.append(result)
                        if result.status == "success":
                            optimization_results.append(result.output_data)

            # Evaluate A/B test if variants provided
            if ab_test_variants:
                ab_exec = await self._execute_agent(
                    "evaluate_ab_test", {"variants": ab_test_variants}, run_id
                )
                run.agent_executions.append(ab_exec)
                run.final_output = {
                    "optimization_results": optimization_results,
                    "ab_test_result": ab_exec.output_data,
                }
            else:
                run.final_output = {"optimization_results": optimization_results}

            run.status = "success"

        except Exception as e:
            run.status = "failed"
            run.error = str(e)

        finally:
            run.completed_at = datetime.utcnow().isoformat()
            run.total_duration_ms = int(
                (datetime.fromisoformat(run.completed_at) -
                 datetime.fromisoformat(run.started_at)).total_seconds() * 1000
            )
            await self._persist_run(run)

        return run

    # -------------------------------------------------------------------------
    # Agent implementations
    # -------------------------------------------------------------------------

    async def _execute_agent(
        self,
        agent_name: str,
        input_data: Dict[str, Any],
        parent_run_id: str,
    ) -> AgentExecution:
        """Execute a single agent and record the result."""
        import uuid
        execution_id = f"{agent_name}_{uuid.uuid4().hex[:8]}"

        execution = AgentExecution(
            agent_name=agent_name,
            execution_id=execution_id,
            status="running",
            started_at=datetime.utcnow().isoformat(),
            input_data=input_data,
            parent_execution_id=parent_run_id,
        )

        agent_func = self._agent_registry.get(agent_name)
        if not agent_func:
            execution.status = "failed"
            execution.error = f"Unknown agent: {agent_name}"
            execution.completed_at = datetime.utcnow().isoformat()
            return execution

        start_time = time.time()
        try:
            # Run agent in thread pool for CPU-bound work
            loop = asyncio.get_event_loop()
            output = await loop.run_in_executor(_executor, agent_func, input_data)

            execution.status = "success"
            execution.output_data = output

        except Exception as e:
            execution.status = "failed"
            execution.error = str(e)
            logger.error(f"Agent {agent_name} failed: {e}")

        finally:
            execution.completed_at = datetime.utcnow().isoformat()
            execution.duration_ms = int((time.time() - start_time) * 1000)

        return execution

    def _run_enrich_lead(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Enrich lead with additional data using NIM."""
        lead_name = input_data.get("lead_name", input_data.get("name", ""))
        company = input_data.get("company", "")
        website = input_data.get("website", "")

        # Use NIM to extract entities and enrich
        prompt = (
            f"Enrich this lead profile: Name: {lead_name}, Company: {company}, Website: {website}. "
            "Return JSON with: industry, company_size, location, intent_signals (list), "
            "pain_points (list), recommended_approach."
        )

        result = nim_chat(
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=512,
        )

        try:
            content = result.get("content", "{}")
            # Try to parse as JSON, fallback to raw
            if content.strip().startswith("{"):
                return json.loads(content)
            return {"raw_enrichment": content}
        except json.JSONDecodeError:
            return {"enrichment_text": result.get("content", "")}

    def _run_score_lead(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Score lead using conversion predictor."""
        result = predict_conversion(
            lead_score=input_data.get("lead_score", 50),
            email_open_rate=input_data.get("email_open_rate", 0),
            email_click_rate=input_data.get("email_click_rate", 0),
            email_reply_rate=input_data.get("email_reply_rate", 0),
            industry=input_data.get("industry", ""),
            company_size=input_data.get("company_size", ""),
        )

        # Calculate final score (0-100)
        base_score = input_data.get("lead_score", 50)
        close_prob = result.get("close_probability", 0)
        final_score = int(min(100, base_score + (close_prob * 50)))

        return {
            "score": final_score,
            "status": "hot" if final_score >= 80 else ("warm" if final_score >= 65 else "medium"),
            "conversion_prediction": result,
        }

    def _run_draft_email(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Draft personalized email using the email workflow."""
        return run_email_workflow(input_data)

    def _run_sync_crm(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Sync lead or activity to CRM."""
        crm_type = input_data.get("crm_type", "salesforce")

        if input_data.get("activity_type"):
            return sync_activity_to_crm(
                activity_type=input_data["activity_type"],
                activity_data=input_data,
                crm_type=crm_type,
                crm_lead_id=input_data.get("crm_lead_id", ""),
            )
        else:
            return sync_lead_to_crm(
                lead_data=input_data,
                crm_type=crm_type,
                operation="upsert",
            )

    def _run_classify_reply(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Classify reply intent and sentiment."""
        return classify_reply(
            reply_text=input_data.get("reply_text", ""),
            lead_name=input_data.get("lead_name", ""),
            company=input_data.get("company", ""),
            original_subject=input_data.get("original_subject", ""),
        )

    def _run_predict_conversion(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Predict conversion probabilities."""
        return predict_conversion(
            lead_score=input_data.get("lead_score", 50),
            email_open_rate=input_data.get("email_open_rate", 0),
            email_click_rate=input_data.get("email_click_rate", 0),
            email_reply_rate=input_data.get("email_reply_rate", 0),
            industry=input_data.get("industry", ""),
            company_size=input_data.get("company_size", ""),
        )

    def _run_predict_send_time(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Predict optimal send time."""
        return predict_send_time(
            industry=input_data.get("industry", ""),
            company_size=input_data.get("company_size", ""),
            timezone=input_data.get("timezone", "UTC"),
            historical_opens=input_data.get("historical_opens", 0),
            historical_clicks=input_data.get("historical_clicks", 0),
            historical_replies=input_data.get("historical_replies", 0),
        )

    def _run_evaluate_ab_test(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate A/B test results."""
        return evaluate_ab_test(
            variants=input_data.get("variants", []),
            test_metric=input_data.get("test_metric", "open_rate"),
        )

    def _run_transcribe_call(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Transcribe call audio segment."""
        return transcribe_segment(
            audio_text=input_data.get("audio_text", ""),
            language=input_data.get("language", "en-US"),
            speaker_label=input_data.get("speaker_label", "unknown"),
        )

    def _run_coaching_recs(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Generate coaching recommendations."""
        return generate_coaching_recommendation(
            conversation_transcript=input_data.get("transcript", []),
            deal_context=input_data.get("deal_context"),
            coaching_mode=input_data.get("coaching_mode", "visual"),
        )

    def _run_analyze_call(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze completed call."""
        return analyze_completed_call(
            conversation_transcript=input_data.get("transcript", []),
            call_duration_seconds=input_data.get("duration_seconds", 0),
            deal_context=input_data.get("deal_context"),
        )

    def _run_full_optimization(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Run full optimization workflow."""
        return run_full_optimization(input_data)

    # -------------------------------------------------------------------------
    # Helpers
    # -------------------------------------------------------------------------

    def _make_reply_decision(
        self,
        intent: str,
        reply_analysis: Dict[str, Any],
        conversion_pred: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Determine action based on reply intent and conversion prediction."""
        actions = {
            "interested": {
                "action": "send_case_study",
                "priority": "high",
                "delay_hours": 24,
            },
            "book_demo": {
                "action": "schedule_meeting",
                "priority": "urgent",
                "delay_hours": 2,
            },
            "pricing_request": {
                "action": "send_pricing_proposal",
                "priority": "high",
                "delay_hours": 4,
            },
            "objection": {
                "action": "send_objection_response",
                "priority": "medium",
                "delay_hours": 12,
            },
            "out_of_office": {
                "action": "schedule_resend",
                "priority": "low",
                "delay_days": 7,
            },
            "not_interested": {
                "action": "mark_cold",
                "priority": "low",
            },
        }

        decision = actions.get(intent, {"action": "manual_review", "priority": "low"})

        # Adjust priority based on conversion prediction
        if conversion_pred.get("close_probability", 0) > 30:
            decision["priority"] = "high"

        decision["intent"] = intent
        decision["confidence"] = reply_analysis.get("confidence", 50)

        return decision

    async def _persist_run(self, run: OrchestrationRun) -> None:
        """Persist run to database and clear from active."""
        if self.db:
            try:
                # Store in agent_executions table (created in migration)
                cursor = self.db.cursor()
                cursor.execute("""
                    INSERT INTO agent_runs (
                        run_id, pipeline_type, status, started_at, completed_at,
                        total_duration_ms, agent_count, final_output, error
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (run_id) DO UPDATE SET
                        status = EXCLUDED.status,
                        completed_at = EXCLUDED.completed_at,
                        total_duration_ms = EXCLUDED.total_duration_ms,
                        final_output = EXCLUDED.final_output,
                        error = EXCLUDED.error
                """, (
                    run.run_id,
                    run.pipeline_type,
                    run.status,
                    run.started_at,
                    run.completed_at,
                    run.total_duration_ms,
                    len(run.agent_executions),
                    json.dumps(run.final_output) if run.final_output else None,
                    run.error,
                ))
                self.db.commit()
            except Exception as e:
                logger.error(f"Failed to persist run {run.run_id}: {e}")

        # Clear from active
        if run.run_id in self._active_runs:
            del self._active_runs[run.run_id]

    def get_active_runs(self) -> List[Dict[str, Any]]:
        """Get all currently active runs."""
        return [
            {
                "run_id": r.run_id,
                "pipeline_type": r.pipeline_type,
                "status": r.status,
                "started_at": r.started_at,
                "agent_count": len(r.agent_executions),
            }
            for r in self._active_runs.values()
        ]


# Singleton instance
_orchestrator: Optional[AgentOrchestrator] = None


def get_orchestrator(db=None, redis=None) -> AgentOrchestrator:
    """Get or create the singleton orchestrator."""
    global _orchestrator
    if _orchestrator is None:
        _orchestrator = AgentOrchestrator(db, redis)
    return _orchestrator
