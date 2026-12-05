"""
Sprint 7: Production Health Monitoring & Metrics
Comprehensive system health checks, Prometheus metrics, and alerting.
"""

import os
import time
import json
import logging
import asyncio
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from dataclasses import dataclass, asdict
from collections import defaultdict

import redis
import psycopg2
from psycopg2 import pool

logger = logging.getLogger(__name__)

# Configuration
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
DATABASE_URL = os.getenv("DATABASE_URL", "")
HEALTH_CHECK_INTERVAL = int(os.getenv("HEALTH_CHECK_INTERVAL", "30"))
METRICS_RETENTION_HOURS = int(os.getenv("METRICS_RETENTION_HOURS", "24"))

# Initialize connections
redis_client = None
db_pool = None

def init_connections():
    global redis_client, db_pool
    try:
        redis_client = redis.from_url(REDIS_URL, decode_responses=True)
    except Exception as e:
        logger.warning(f"Redis init failed: {e}")

    if DATABASE_URL:
        try:
            db_pool = pool.ThreadedConnectionPool(
                minconn=1,
                maxconn=10,
                dsn=DATABASE_URL
            )
        except Exception as e:
            logger.warning(f"DB pool init failed: {e}")


@dataclass
class HealthCheck:
    component: str
    status: str  # healthy, degraded, unhealthy
    latency_ms: int
    details: Dict[str, Any]
    last_check: str


@dataclass
class SystemHealth:
    status: str
    checks: List[HealthCheck]
    uptime_seconds: int
    version: str
    timestamp: str


class HealthMonitor:
    """Comprehensive health monitoring for all system components."""

    def __init__(self):
        self.start_time = time.time()
        self._check_history: Dict[str, List[HealthCheck]] = defaultdict(list)
        self._alert_state: Dict[str, Dict[str, Any]] = {}

    async def check_database(self) -> HealthCheck:
        """Check database connectivity and query latency."""
        start = time.time()
        details = {}
        status = "healthy"

        if not db_pool:
            return HealthCheck(
                component="database",
                status="unhealthy",
                latency_ms=0,
                details={"error": "Connection pool not initialized"},
                last_check=datetime.utcnow().isoformat(),
            )

        try:
            conn = db_pool.getconn(timeout=5)
            cursor = conn.cursor()

            # Simple query
            cursor.execute("SELECT 1")
            cursor.fetchone()

            # Check connection count
            cursor.execute("SELECT count(*) FROM pg_stat_activity WHERE state = 'active'")
            active_conns = cursor.fetchone()[0]
            details["active_connections"] = active_conns

            # Check for long-running queries
            cursor.execute("""
                SELECT count(*) FROM pg_stat_activity
                WHERE state = 'active' AND query_start < NOW() - INTERVAL '30 seconds'
            """)
            long_queries = cursor.fetchone()[0]
            details["long_running_queries"] = long_queries

            cursor.close()
            db_pool.putconn(conn)

            latency = int((time.time() - start) * 1000)
            details["latency_ms"] = latency

            if latency > 1000:
                status = "degraded"
            if active_conns > 50 or long_queries > 5:
                status = "degraded"

        except Exception as e:
            status = "unhealthy"
            details["error"] = str(e)
            latency = int((time.time() - start) * 1000)

        return HealthCheck(
            component="database",
            status=status,
            latency_ms=latency,
            details=details,
            last_check=datetime.utcnow().isoformat(),
        )

    async def check_redis(self) -> HealthCheck:
        """Check Redis connectivity and memory usage."""
        start = time.time()
        details = {}
        status = "healthy"

        if not redis_client:
            return HealthCheck(
                component="redis",
                status="unhealthy",
                latency_ms=0,
                details={"error": "Redis client not initialized"},
                last_check=datetime.utcnow().isoformat(),
            )

        try:
            # Ping
            redis_client.ping()

            # Get memory info
            info = redis_client.info("memory")
            details["used_memory_mb"] = info.get("used_memory", 0) / (1024 * 1024)
            details["max_memory_mb"] = info.get("maxmemory", 0) / (1024 * 1024) if info.get("maxmemory") else 0

            # Get key count
            key_count = redis_client.dbsize()
            details["key_count"] = key_count

            # Check for slow queries
            slowlog_len = redis_client.slowlog_len()
            details["slowlog_length"] = slowlog_len

            latency = int((time.time() - start) * 1000)
            details["latency_ms"] = latency

            mem_usage = details["used_memory_mb"]
            if mem_usage > 500:
                status = "degraded"
            if mem_usage > 1000 or latency > 100:
                status = "degraded"

        except Exception as e:
            status = "unhealthy"
            details["error"] = str(e)
            latency = int((time.time() - start) * 1000)

        return HealthCheck(
            component="redis",
            status=status,
            latency_ms=latency,
            details=details,
            last_check=datetime.utcnow().isoformat(),
        )

    async def check_agents(self) -> HealthCheck:
        """Check agent execution pipeline health."""
        start = time.time()
        details = {}
        status = "healthy"

        try:
            # Check recent agent executions
            if db_pool:
                conn = db_pool.getconn(timeout=5)
                cursor = conn.cursor()

                cursor.execute("""
                    SELECT status, count(*)
                    FROM agent_runs
                    WHERE started_at > NOW() - INTERVAL '1 hour'
                    GROUP BY status
                """)
                status_counts = dict(cursor.fetchall())
                details["runs_last_hour"] = status_counts

                # Check for high failure rate
                total = sum(status_counts.values())
                failed = status_counts.get("failed", 0)
                if total > 10 and (failed / total) > 0.2:
                    status = "degraded"
                    details["warning"] = f"High failure rate: {failed}/{total}"

                # Check active runs
                cursor.execute("""
                    SELECT count(*) FROM agent_runs
                    WHERE status = 'running' AND started_at > NOW() - INTERVAL '30 minutes'
                """)
                active = cursor.fetchone()[0]
                details["active_runs"] = active

                cursor.close()
                db_pool.putconn(conn)

            latency = int((time.time() - start) * 1000)

        except Exception as e:
            status = "degraded"
            details["error"] = str(e)
            latency = int((time.time() - start) * 1000)

        return HealthCheck(
            component="agents",
            status=status,
            latency_ms=latency,
            details=details,
            last_check=datetime.utcnow().isoformat(),
        )

    async def check_external_apis(self) -> HealthCheck:
        """Check external API connectivity (NIM, SendGrid, etc.)."""
        start = time.time()
        details = {}
        status = "healthy"

        checks = []

        # Check NIM API (if configured)
        nim_api_key = os.getenv("NVIDIA_NIM_API_KEY", "")
        if nim_api_key:
            try:
                import requests
                resp = requests.get(
                    "https://integrate.api.nvidia.com/v1/models",
                    headers={"Authorization": f"Bearer {nim_api_key}"},
                    timeout=10,
                )
                if resp.status_code == 200:
                    checks.append(("nim", "healthy"))
                else:
                    checks.append(("nim", f"error_{resp.status_code}"))
                    status = "degraded"
            except Exception as e:
                checks.append(("nim", f"error: {str(e)[:50]}"))
                status = "degraded"
        else:
            checks.append(("nim", "not_configured"))

        details["api_checks"] = checks
        latency = int((time.time() - start) * 1000)

        return HealthCheck(
            component="external_apis",
            status=status,
            latency_ms=latency,
            details=details,
            last_check=datetime.utcnow().isoformat(),
        )

    async def get_system_health(self) -> SystemHealth:
        """Run all health checks and return system status."""
        checks = await asyncio.gather(
            self.check_database(),
            self.check_redis(),
            self.check_agents(),
            self.check_external_apis(),
        )

        # Determine overall status
        statuses = [c.status for c in checks]
        if "unhealthy" in statuses:
            overall = "unhealthy"
        elif "degraded" in statuses:
            overall = "degraded"
        else:
            overall = "healthy"

        return SystemHealth(
            status=overall,
            checks=checks,
            uptime_seconds=int(time.time() - self.start_time),
            version=os.getenv("APP_VERSION", "1.0.0"),
            timestamp=datetime.utcnow().isoformat(),
        )


class MetricsCollector:
    """Prometheus-style metrics collection."""

    def __init__(self, redis_client=None):
        self.redis = redis_client
        self._counters: Dict[str, int] = defaultdict(int)
        self._gauges: Dict[str, float] = {}
        self._histograms: Dict[str, List[float]] = defaultdict(list)

    def increment_counter(self, name: str, labels: Dict[str, str] = None, value: int = 1):
        """Increment a counter metric."""
        key = self._make_key(name, labels)
        self._counters[key] += value
        if self.redis:
            self.redis.incrby(f"counter:{key}", value)

    def set_gauge(self, name: str, labels: Dict[str, str] = None, value: float = 0):
        """Set a gauge metric value."""
        key = self._make_key(name, labels)
        self._gauges[key] = value
        if self.redis:
            self.redis.set(f"gauge:{key}", value)

    def observe_histogram(self, name: str, labels: Dict[str, str] = None, value: float = 0):
        """Observe a histogram value."""
        key = self._make_key(name, labels)
        self._histograms[key].append(value)
        if self.redis:
            self.redis.lpush(f"histogram:{key}", value)
            self.redis.ltrim(f"histogram:{key}", 0, 999)

    def _make_key(self, name: str, labels: Dict[str, str] = None) -> str:
        """Create metric key with labels."""
        if not labels:
            return name
        label_str = ",".join(f'{k}="{v}"' for k, v in sorted(labels.items()))
        return f"{name}{{{label_str}}}"

    def get_prometheus_format(self) -> str:
        """Export metrics in Prometheus text format."""
        lines = []

        # Counters
        for key, value in sorted(self._counters.items()):
            lines.append(f"# TYPE {key.split('{')[0]} counter")
            lines.append(f"{key} {value}")

        # Gauges
        for key, value in sorted(self._gauges.items()):
            lines.append(f"# TYPE {key.split('{')[0]} gauge")
            lines.append(f"{key} {value}")

        # Histograms (simplified - just report count and sum)
        for key, values in sorted(self._histograms.items()):
            if values:
                base_name = key.split('{')[0]
                count = len(values)
                total = sum(values)
                lines.append(f"# TYPE {base_name} histogram")
                lines.append(f"{base_name}_count {count}")
                lines.append(f"{base_name}_sum {total:.2f}")

        return "\n".join(lines)

    def get_json_metrics(self) -> Dict[str, Any]:
        """Export metrics as JSON."""
        return {
            "counters": dict(self._counters),
            "gauges": dict(self._gauges),
            "histograms": {
                k: {"count": len(v), "sum": sum(v), "avg": sum(v) / len(v) if v else 0}
                for k, v in self._histograms.items() if v
            },
            "timestamp": datetime.utcnow().isoformat(),
        }


class AlertManager:
    """Simple alerting with threshold-based rules."""

    def __init__(self, redis_client=None):
        self.redis = redis_client
        self._rules: List[Dict[str, Any]] = []
        self._alert_state: Dict[str, Dict[str, Any]] = {}

    def add_rule(
        self,
        name: str,
        condition: str,  # e.g., "response_time > 2000"
        severity: str,  # warning, critical
        cooldown_minutes: int = 5,
    ):
        """Add an alerting rule."""
        self._rules.append({
            "name": name,
            "condition": condition,
            "severity": severity,
            "cooldown_minutes": cooldown_minutes,
        })

    def evaluate(self, metrics: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Evaluate all rules against current metrics."""
        alerts = []
        now = datetime.utcnow()

        for rule in self._rules:
            # Parse and evaluate condition
            try:
                result = self._evaluate_condition(rule["condition"], metrics)
                if result:
                    # Check cooldown
                    last_alert = self._alert_state.get(rule["name"], {}).get("last_fired")
                    if last_alert:
                        last_time = datetime.fromisoformat(last_alert)
                        if (now - last_time).total_seconds() < rule["cooldown_minutes"] * 60:
                            continue

                    alert = {
                        "rule": rule["name"],
                        "severity": rule["severity"],
                        "condition": rule["condition"],
                        "timestamp": now.isoformat(),
                    }
                    alerts.append(alert)
                    self._alert_state[rule["name"]] = {
                        "last_fired": now.isoformat(),
                        "severity": rule["severity"],
                    }

                    # Store in Redis for persistence
                    if self.redis:
                        self.redis.lpush("alerts:history", json.dumps(alert))
                        self.redis.ltrim("alerts:history", 0, 99)

            except Exception as e:
                logger.error(f"Alert rule evaluation failed: {rule['name']}: {e}")

        return alerts

    def _evaluate_condition(self, condition: str, metrics: Dict[str, Any]) -> bool:
        """Evaluate a simple condition string."""
        # Simple parser for "metric > value" conditions
        parts = condition.split()
        if len(parts) != 3:
            return False

        metric_name, operator, threshold = parts

        # Get metric value
        value = metrics.get("counters", {}).get(metric_name)
        if value is None:
            value = metrics.get("gauges", {}).get(metric_name, 0)

        try:
            threshold_val = float(threshold)
        except ValueError:
            return False

        if operator == ">":
            return float(value) > threshold_val
        elif operator == "<":
            return float(value) < threshold_val
        elif operator == ">=":
            return float(value) >= threshold_val
        elif operator == "<=":
            return float(value) <= threshold_val
        elif operator == "==":
            return float(value) == threshold_val

        return False

    def get_recent_alerts(self, limit: int = 20) -> List[Dict[str, Any]]:
        """Get recent alerts from Redis."""
        if not self.redis:
            return []
        alerts = self.redis.lrange("alerts:history", 0, limit - 1)
        return [json.loads(a) for a in alerts if a]


# Singleton instances
_health_monitor: Optional[HealthMonitor] = None
_metrics_collector: Optional[MetricsCollector] = None
_alert_manager: Optional[AlertManager] = None


def get_health_monitor() -> HealthMonitor:
    global _health_monitor
    if _health_monitor is None:
        _health_monitor = HealthMonitor()
    return _health_monitor


def get_metrics_collector() -> MetricsCollector:
    global _metrics_collector
    if _metrics_collector is None:
        _metrics_collector = MetricsCollector(redis_client)
    return _metrics_collector


def get_alert_manager() -> AlertManager:
    global _alert_manager
    if _alert_manager is None:
        _alert_manager = AlertManager(redis_client)
        # Add default rules
        _alert_manager.add_rule(
            "high_response_time",
            "http_request_duration_ms > 5000",
            "warning",
            cooldown_minutes=5,
        )
        _alert_manager.add_rule(
            "high_failure_rate",
            "agent_runs_failed > 10",
            "critical",
            cooldown_minutes=10,
        )
    return _alert_manager


# Initialize on module load
init_connections()
