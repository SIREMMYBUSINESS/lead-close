"""
Sprint 7: Error Handling & Logging Utilities
Production-ready error handling, structured logging, and request tracing.
"""

import os
import sys
import json
import logging
import traceback
import hashlib
from datetime import datetime
from typing import Dict, Any, Optional, Callable
from functools import wraps
from contextlib import contextmanager

# Configure structured logging
LOG_FORMAT = os.getenv("LOG_FORMAT", "json")
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")


class StructuredFormatter(logging.Formatter):
    """JSON-formatted log output."""

    def format(self, record):
        log_entry = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno,
        }

        # Add exception info if present
        if record.exc_info:
            log_entry["exception"] = {
                "type": record.exc_info[0].__name__ if record.exc_info[0] else None,
                "message": str(record.exc_info[1]) if record.exc_info[1] else None,
                "traceback": traceback.format_exception(*record.exc_info),
            }

        # Add extra fields
        for key, value in record.__dict__.items():
            if key not in (
                "name", "msg", "args", "created", "filename", "funcName",
                "levelname", "levelno", "lineno", "module", "msecs",
                "pathname", "process", "processName", "relativeCreated",
                "stack_info", "exc_info", "exc_text", "message",
            ):
                if not key.startswith("_"):
                    log_entry[key] = value

        return json.dumps(log_entry, default=str)


def setup_logging(service_name: str = "leadclose-ai"):
    """Configure logging for the service."""
    logger = logging.getLogger()
    logger.setLevel(getattr(logging, LOG_LEVEL.upper(), logging.INFO))

    # Remove existing handlers
    for handler in logger.handlers[:]:
        logger.removeHandler(handler)

    # Add console handler with structured format
    handler = logging.StreamHandler(sys.stdout)
    if LOG_FORMAT == "json":
        handler.setFormatter(StructuredFormatter())
    else:
        handler.setFormatter(logging.Formatter(
            "%(asctime)s [%(levelname)s] %(name)s:%(lineno)d %(message)s"
        ))

    logger.addHandler(handler)

    # Add request ID filter
    handler.addFilter(RequestIdFilter())

    return logger


class RequestIdFilter(logging.Filter):
    """Add request ID to all log records."""

    def filter(self, record):
        record.request_id = getattr(record, "request_id", "-")
        record.user_id = getattr(record, "user_id", "-")
        return True


# Exception hierarchy
class LeadCloseError(Exception):
    """Base exception for LeadClose AI errors."""

    def __init__(self, message: str, code: str = "INTERNAL_ERROR", details: Dict[str, Any] = None):
        super().__init__(message)
        self.message = message
        self.code = code
        self.details = details or {}
        self.timestamp = datetime.utcnow().isoformat()

    def to_dict(self) -> Dict[str, Any]:
        return {
            "error": self.code,
            "message": self.message,
            "details": self.details,
            "timestamp": self.timestamp,
        }


class ValidationError(LeadCloseError):
    """Validation error."""

    def __init__(self, message: str, field: str = None):
        super().__init__(message, "VALIDATION_ERROR", {"field": field})


class AuthenticationError(LeadCloseError):
    """Authentication error."""

    def __init__(self, message: str = "Authentication failed"):
        super().__init__(message, "AUTHENTICATION_ERROR")


class AuthorizationError(LeadCloseError):
    """Authorization error."""

    def __init__(self, message: str = "Access denied"):
        super().__init__(message, "AUTHORIZATION_ERROR")


class RateLimitError(LeadCloseError):
    """Rate limit exceeded."""

    def __init__(self, retry_after: int = 60):
        super().__init__(
            f"Rate limit exceeded. Retry after {retry_after} seconds.",
            "RATE_LIMIT_EXCEEDED",
            {"retry_after": retry_after},
        )


class ExternalServiceError(LeadCloseError):
    """External service unavailable."""

    def __init__(self, service: str, original_error: str = None):
        super().__init__(
            f"External service {service} is unavailable",
            "EXTERNAL_SERVICE_ERROR",
            {"service": service, "original_error": original_error},
        )


class AIModelError(LeadCloseError):
    """AI model inference error."""

    def __init__(self, model: str, message: str):
        super().__init__(
            f"AI model {model} error: {message}",
            "AI_MODEL_ERROR",
            {"model": model},
        )


class AgentExecutionError(LeadCloseError):
    """Agent pipeline execution error."""

    def __init__(self, agent: str, run_id: str, original_error: str = None):
        super().__init__(
            f"Agent {agent} execution failed",
            "AGENT_EXECUTION_ERROR",
            {"agent": agent, "run_id": run_id, "original_error": original_error},
        )


# Error tracking
class ErrorTracker:
    """Track and aggregate errors for alerting."""

    def __init__(self, redis_client=None):
        self.redis = redis_client
        self._errors: Dict[str, int] = {}
        self._error_samples: Dict[str, list] = {}

    def track_error(self, error: Exception, context: Dict[str, Any] = None):
        """Track an error occurrence."""
        error_key = self._get_error_key(error)

        # Increment counter
        self._errors[error_key] = self._errors.get(error_key, 0) + 1

        # Store sample
        if error_key not in self._error_samples:
            self._error_samples[error_key] = []
        if len(self._error_samples[error_key]) < 5:
            self._error_samples[error_key].append({
                "error": str(error),
                "context": context,
                "timestamp": datetime.utcnow().isoformat(),
            })

        # Persist to Redis
        if self.redis:
            self.redis.hincrby("errors:count", error_key, 1)
            self.redis.lpush(f"errors:samples:{error_key}", json.dumps({
                "error": str(error),
                "context": context,
                "timestamp": datetime.utcnow().isoformat(),
            }, default=str))
            self.redis.ltrim(f"errors:samples:{error_key}", 0, 4)

    def _get_error_key(self, error: Exception) -> str:
        """Generate a key for error aggregation."""
        error_type = type(error).__name__
        if isinstance(error, LeadCloseError):
            return f"{error_type}:{error.code}"
        return error_type

    def get_error_stats(self) -> Dict[str, Any]:
        """Get error statistics."""
        return {
            "error_counts": dict(self._errors),
            "unique_errors": len(self._errors),
            "total_errors": sum(self._errors.values()),
            "samples": dict(self._error_samples),
        }

    def clear_stats(self):
        """Clear error statistics."""
        self._errors.clear()
        self._error_samples.clear()
        if self.redis:
            self.redis.delete("errors:count")


# Request tracing
class RequestTracer:
    """Trace request execution for debugging."""

    def __init__(self):
        self._traces: Dict[str, list] = {}

    def start_trace(self, request_id: str) -> str:
        """Start a new trace."""
        self._traces[request_id] = [{
            "event": "start",
            "timestamp": datetime.utcnow().isoformat(),
        }]
        return request_id

    def add_event(self, request_id: str, event: str, details: Dict[str, Any] = None):
        """Add event to trace."""
        if request_id in self._traces:
            self._traces[request_id].append({
                "event": event,
                "timestamp": datetime.utcnow().isoformat(),
                "details": details or {},
            })

    def end_trace(self, request_id: str) -> Dict[str, Any]:
        """End trace and return summary."""
        if request_id not in self._traces:
            return {}

        events = self._traces[request_id]
        events.append({
            "event": "end",
            "timestamp": datetime.utcnow().isoformat(),
        })

        duration_ms = 0
        if len(events) >= 2:
            start = datetime.fromisoformat(events[0]["timestamp"])
            end = datetime.fromisoformat(events[-1]["timestamp"])
            duration_ms = int((end - start).total_seconds() * 1000)

        trace = {
            "request_id": request_id,
            "duration_ms": duration_ms,
            "events": events,
        }

        # Store in Redis for analysis
        # ... (omitted for brevity)

        return trace


# Decorators
def handle_errors(func: Callable) -> Callable:
    """Decorator for standardized error handling."""

    @wraps(func)
    async def async_wrapper(*args, **kwargs):
        try:
            return await func(*args, **kwargs)
        except LeadCloseError:
            raise
        except Exception as e:
            # Wrap unknown errors
            raise LeadCloseError(
                message=str(e),
                code="INTERNAL_ERROR",
                details={"original_type": type(e).__name__},
            ) from e

    @wraps(func)
    def sync_wrapper(*args, **kwargs):
        try:
            return func(*args, **kwargs)
        except LeadCloseError:
            raise
        except Exception as e:
            raise LeadCloseError(
                message=str(e),
                code="INTERNAL_ERROR",
                details={"original_type": type(e).__name__},
            ) from e

    import asyncio
    if asyncio.iscoroutinefunction(func):
        return async_wrapper
    return sync_wrapper


def retry(max_attempts: int = 3, delay_seconds: float = 1.0, backoff: float = 2.0):
    """Retry decorator with exponential backoff."""

    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def async_wrapper(*args, **kwargs):
            last_error = None
            for attempt in range(max_attempts):
                try:
                    return await func(*args, **kwargs)
                except Exception as e:
                    last_error = e
                    if attempt < max_attempts - 1:
                        wait = delay_seconds * (backoff ** attempt)
                        await asyncio.sleep(wait)
            raise last_error

        @wraps(func)
        def sync_wrapper(*args, **kwargs):
            last_error = None
            for attempt in range(max_attempts):
                try:
                    return func(*args, **kwargs)
                except Exception as e:
                    last_error = e
                    if attempt < max_attempts - 1:
                        wait = delay_seconds * (backoff ** attempt)
                        time.sleep(wait)
            raise last_error

        import asyncio
        import time
        if asyncio.iscoroutinefunction(func):
            return async_wrapper
        return sync_wrapper

    return decorator


def rate_limit(max_requests: int = 100, window_seconds: int = 60):
    """Rate limiting decorator."""

    def decorator(func: Callable) -> Callable:
        lock = asyncio.Lock()
        requests = []

        @wraps(func)
        async def wrapper(*args, **kwargs):
            now = time.time()
            cutoff = now - window_seconds

            async with lock:
                # Clean old requests
                nonlocal requests
                requests = [r for r in requests if r > cutoff]

                if len(requests) >= max_requests:
                    raise RateLimitError(
                        retry_after=int(window_seconds - (now - requests[0]))
                    )

                requests.append(now)

            return await func(*args, **kwargs)

        import asyncio
        import time
        if asyncio.iscoroutinefunction(func):
            return wrapper
        return func

    return decorator


# Context managers
@contextmanager
def error_context(error_tracker: ErrorTracker = None, **context):
    """Context manager for error tracking."""
    try:
        yield
    except Exception as e:
        if error_tracker:
            error_tracker.track_error(e, context)
        raise


# Singleton
error_tracker: Optional[ErrorTracker] = None
request_tracer: Optional[RequestTracer] = None


def get_error_tracker(redis_client=None) -> ErrorTracker:
    global error_tracker
    if error_tracker is None:
        error_tracker = ErrorTracker(redis_client)
    return error_tracker


def get_request_tracer() -> RequestTracer:
    global request_tracer
    if request_tracer is None:
        request_tracer = RequestTracer()
    return request_tracer
