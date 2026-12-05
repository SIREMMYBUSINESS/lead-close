import os
import json
import time
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from functools import lru_cache
from typing import Optional, List

import numpy as np
import requests
import tensorflow as tf
from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, jwk
from jose.utils import base64url_decode
from pydantic import BaseModel
from redis import Redis
from sqlalchemy import create_engine, Column, Integer, String, Float, text
from sqlalchemy.orm import sessionmaker, declarative_base, Session

# -----------------------------------------------------------------------------
# App bootstrap
# -----------------------------------------------------------------------------

app = FastAPI(title="LeadClose AI - ML & Email Backend")

# CORS - Must be configured before routes
_default_origins = [
    "https://zp1v56uxy8rdx5ypatb0ockcb9tr6a-oci3--5173--96435430.local-credentialless.webcontainer-api.io",
    "https://startling-vacherin-1cbe0f.netlify.app",
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
]

# Get additional origins from environment
_frontend_env = os.getenv("FRONTEND_ORIGINS", "")
if _frontend_env:
    _env_origins = [o.strip().rstrip("/") for o in _frontend_env.split(",") if o.strip()]
    _default_origins.extend(_env_origins)

# Remove duplicates while preserving order
allow_origins = list(dict.fromkeys([o.rstrip("/") for o in _default_origins]))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=[
        "Accept",
        "Accept-Language",
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "X-CSRF-Token",
        "Cache-Control",
    ],
    expose_headers=["X-Total-Count"],
    max_age=600,
)

if __name__ == "__main__":
    # Railway injects PORT env var, fallback to 8000 for local dev
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("src.main:app", host="0.0.0.0", port=port, reload=False)

# -----------------------------------------------------------------------------
# Auth0 setup
# -----------------------------------------------------------------------------
AUTH0_DOMAIN = os.getenv("AUTH0_DOMAIN", "").strip()
AUTH0_AUDIENCE = os.getenv("AUTH0_API_AUDIENCE", "").strip()
ALGORITHMS = ["RS256"]
http_bearer = HTTPBearer(auto_error=False)

def _raise_unauthorized(detail="Unauthorized"):
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )

@lru_cache(maxsize=1)
def get_jwks() -> dict:
    if not AUTH0_DOMAIN:
        return {}
    url = f"https://{AUTH0_DOMAIN}/.well-known/jwks.json"
    resp = requests.get(url, timeout=10)
    resp.raise_for_status()
    return resp.json()

def verify_jwt(token: str) -> dict:
    if not AUTH0_DOMAIN or not AUTH0_AUDIENCE:
        return {"sub": "dev-user", "scope": ""}
    unverified_header = jwt.get_unverified_header(token)
    kid = unverified_header.get("kid")
    jwks = get_jwks()
    keys = jwks.get("keys", [])
    public_key = None
    for key in keys:
        if key.get("kid") == kid:
            public_key = jwk.construct(key)
            break
    if public_key is None:
        _raise_unauthorized("Invalid token header (kid).")
    message, encoded_sig = token.rsplit(".", 1)
    decoded_sig = base64url_decode(encoded_sig.encode("utf-8"))
    if not public_key.verify(message.encode("utf-8"), decoded_sig):
        _raise_unauthorized("Invalid token signature.")
    issuer = f"https://{AUTH0_DOMAIN}/"
    payload = jwt.decode(
        token,
        public_key,
        algorithms=ALGORITHMS,
        audience=AUTH0_AUDIENCE,
        issuer=issuer,
    )
    return payload

async def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(http_bearer)):
    if credentials is None or credentials.scheme.lower() != "bearer":
        _raise_unauthorized("Missing bearer token.")
    try:
        return verify_jwt(credentials.credentials)
    except HTTPException:
        raise
    except Exception:
        _raise_unauthorized("Invalid token.")

# -----------------------------------------------------------------------------
# Database setup
# -----------------------------------------------------------------------------
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL env var is required.")

engine = create_engine(DATABASE_URL, pool_pre_ping=True, pool_recycle=300)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Prediction(Base):
    __tablename__ = "predictions"
    id = Column(Integer, primary_key=True, index=True)
    input_data = Column(String)
    result = Column(Float)
    user_id = Column(String, index=True)
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())

try:
    Base.metadata.create_all(bind=engine)
except Exception:
    pass

# -----------------------------------------------------------------------------
# Redis setup
# -----------------------------------------------------------------------------
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))
REDIS_DB = int(os.getenv("REDIS_DB", "0"))
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD")
redis_client = Redis(
    host=REDIS_HOST,
    port=REDIS_PORT,
    db=REDIS_DB,
    password=REDIS_PASSWORD,
    decode_responses=True
)

# -----------------------------------------------------------------------------
# ML model
# -----------------------------------------------------------------------------
class MLModel:
    def __init__(self, model_path="model.h5"):
        self.model = self._load_model(model_path)
    def _load_model(self, model_path: str):
        if os.path.exists(model_path):
            return tf.keras.models.load_model(model_path)
        model = tf.keras.Sequential([
            tf.keras.layers.Input(shape=(10,)),
            tf.keras.layers.Dense(64, activation="relu"),
            tf.keras.layers.Dense(32, activation="relu"),
            tf.keras.layers.Dense(1),
        ])
        model.compile(optimizer="adam", loss="mse")
        return model

ml_model = MLModel()

# -----------------------------------------------------------------------------
# Optional NIM pipeline
# -----------------------------------------------------------------------------
def _run_nim(payload: dict):
    try:
        from src.agents.nim_pipeline import run_nim_pipeline
        return run_nim_pipeline(payload)
    except Exception as e:
        return {"status": "error", "message": f"NIM pipeline unavailable: {e}"}

# -----------------------------------------------------------------------------
# Pydantic schemas
# -----------------------------------------------------------------------------
class PredictionInput(BaseModel):
    features: List[float]

class PredictionOutput(BaseModel):
    result: float

class RedisSetRequest(BaseModel):
    key: str
    value: str

# -----------------------------------------------------------------------------
# Dependencies
# -----------------------------------------------------------------------------
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# -----------------------------------------------------------------------------
# Routes
# -----------------------------------------------------------------------------
@app.get("/health")
async def health_check():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    try:
        redis_client.ping()
        redis_ok = True
    except Exception:
        redis_ok = False

    return {
        "status": "healthy" if db_ok and redis_ok else "degraded",
        "time": datetime.utcnow().isoformat() + "Z",
        "db": "ok" if db_ok else "error",
        "redis": "ok" if redis_ok else "error",
        "auth0": "configured" if AUTH0_DOMAIN and AUTH0_AUDIENCE else "not_configured",
    }

@app.get("/db-test")
def db_test():
    try:
        with engine.connect() as conn:
            r = conn.execute(text("SELECT 1")).scalar()
        return {"status": "Database OK", "result": int(r)}
    except Exception as e:
        return {"status": "Database ERROR", "error": str(e)}

@app.post("/nim-agent")
async def nim_agent(request: Request, user: dict = Depends(get_current_user)):
    body = await request.json()
    return _run_nim({
        "lead_id": body.get("lead_id"),
        "crm_data": body.get("crm_data"),
        "user": user.get("sub")
    })

@app.post("/predict", response_model=PredictionOutput)
async def predict(
    input_data: PredictionInput,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cache_key = f"prediction:{user['sub']}:{json.dumps(input_data.features)}"
    cached = redis_client.get(cache_key)
    if cached is not None:
        return PredictionOutput(result=float(cached))
    features = np.array(input_data.features, dtype=np.float32).reshape(1, -1)
    pred = ml_model.model.predict(features, verbose=0)[0][0]
    db.add(Prediction(
        input_data=json.dumps(input_data.features),
        result=float(pred),
        user_id=user["sub"],
    ))
    db.commit()
    cache_ttl = int(os.getenv("CACHE_TTL_SECONDS", "3600"))
    redis_client.setex(cache_key, cache_ttl, str(pred))
    return PredictionOutput(result=float(pred))

@app.get("/predictions")
async def get_predictions(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(Prediction).filter(Prediction.user_id == user["sub"]).all()
    return [
        {
            "id": r.id,
            "input_data": r.input_data,
            "result": r.result,
            "created_at": r.created_at,
        }
        for r in rows
    ]

# -----------------------------------------------------------------------------
# Email automation router
# -----------------------------------------------------------------------------
from src.email.routes import router as email_router
app.include_router(email_router)

# -----------------------------------------------------------------------------
# AI email generation router
# -----------------------------------------------------------------------------
from src.email.ai_routes import router as ai_router
app.include_router(ai_router)

# -----------------------------------------------------------------------------
# Sprint 3: Optimization & Revenue Intelligence router
# -----------------------------------------------------------------------------
from src.email.optimization_routes import router as optimization_router
app.include_router(optimization_router)

# -----------------------------------------------------------------------------
# Sprint 4: NIM, Riva, CRM Sync, Coaching
# -----------------------------------------------------------------------------
from src.email.sprint4_routes import router as sprint4_router
app.include_router(sprint4_router)

# -----------------------------------------------------------------------------
# Lead Scoring endpoint
# -----------------------------------------------------------------------------

class LeadScoreRequest(BaseModel):
    lead_id: str
    lead_score: float = 50
    email_open_rate: float = 0
    email_click_rate: float = 0
    email_reply_rate: float = 0
    meetings_scheduled: int = 0
    calls_completed: int = 0
    industry: str = ""
    company_size: str = ""
    job_title: str = ""
    source: str = ""
    days_since_created: int = 0
    engagement_events: int = 0
    website_visits: int = 0

class LeadScoreResponse(BaseModel):
    lead_id: str
    score: int
    status: str
    reply_probability: float
    meeting_probability: float
    close_probability: float
    priority: str
    top_drivers: list
    model_version: str

@app.post("/leads/score", response_model=LeadScoreResponse)
async def score_lead(
    request: LeadScoreRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Score a lead using the NIM-powered conversion predictor."""
    cache_key = f"lead_score:{user['sub']}:{request.lead_id}"
    cached = redis_client.get(cache_key)
    if cached:
        try:
            return LeadScoreResponse(**json.loads(cached))
        except Exception:
            pass

    try:
        from src.agents.conversion_predictor import predict_conversion
        result = predict_conversion(
            lead_score=request.lead_score,
            email_open_rate=request.email_open_rate,
            email_click_rate=request.email_click_rate,
            email_reply_rate=request.email_reply_rate,
            meetings_scheduled=request.meetings_scheduled,
            calls_completed=request.calls_completed,
            industry=request.industry,
            company_size=request.company_size,
            job_title=request.job_title,
            source=request.source,
            days_since_created=request.days_since_created,
            engagement_events=request.engagement_events,
            website_visits=request.website_visits,
        )
    except Exception as e:
        # Fallback: deterministic rule-based score
        s = request.lead_score
        result = {
            "reply_probability": min(0.95, s * 0.008),
            "meeting_probability": min(0.80, s * 0.006),
            "close_probability": min(0.50, s * 0.004),
            "priority": "high" if s >= 75 else ("medium" if s >= 50 else "low"),
            "top_drivers": ["Lead score"],
            "model_version": "fallback",
        }

    # Determine overall score and status
    final_score = int(min(100, max(0, request.lead_score)))
    if final_score >= 80:
        status_val = "hot"
    elif final_score >= 65:
        status_val = "warm"
    elif final_score >= 45:
        status_val = "medium"
    else:
        status_val = "cold"

    response = LeadScoreResponse(
        lead_id=request.lead_id,
        score=final_score,
        status=status_val,
        reply_probability=round(result.get("reply_probability", 0), 3),
        meeting_probability=round(result.get("meeting_probability", 0), 3),
        close_probability=round(result.get("close_probability", 0), 3),
        priority=result.get("priority", "medium"),
        top_drivers=result.get("top_drivers", []),
        model_version=result.get("model_version", "v1"),
    )

    redis_client.setex(cache_key, 300, json.dumps(response.dict()))
    return response

# -----------------------------------------------------------------------------
# Redis helper endpoints
# -----------------------------------------------------------------------------
@app.get("/redis/get/{key}")
async def redis_get(key: str, user: dict = Depends(get_current_user)):
    value = redis_client.get(key)
    return {"key": key, "value": value}

@app.post("/redis/set")
async def redis_set(data: RedisSetRequest, user: dict = Depends(get_current_user)):
    redis_client.set(data.key, data.value)
    return {"status": "ok", "key": data.key, "value": data.value}

# -----------------------------------------------------------------------------
# Sprint 6: Autonomous Agent Orchestration
# -----------------------------------------------------------------------------
from src.email.sprint6_routes import router as sprint6_router
app.include_router(sprint6_router)

# -----------------------------------------------------------------------------
# Sprint 7: Production Health Monitoring & Metrics
# -----------------------------------------------------------------------------
from src.health_monitor import get_health_monitor, get_metrics_collector, get_alert_manager


@app.get("/health/detailed")
async def health_detailed():
    """Detailed health check with all components."""
    monitor = get_health_monitor()
    health = await monitor.get_system_health()
    return {
        "status": health.status,
        "uptime_seconds": health.uptime_seconds,
        "version": health.version,
        "timestamp": health.timestamp,
        "checks": [
            {
                "component": c.component,
                "status": c.status,
                "latency_ms": c.latency_ms,
                "details": c.details,
            }
            for c in health.checks
        ],
    }


@app.get("/metrics")
async def prometheus_metrics():
    """Prometheus-compatible metrics endpoint."""
    collector = get_metrics_collector()
    return collector.get_prometheus_format()


@app.get("/metrics/json")
async def json_metrics():
    """JSON metrics for dashboards."""
    collector = get_metrics_collector()
    return collector.get_json_metrics()


@app.get("/alerts")
async def get_alerts():
    """Get recent system alerts."""
    manager = get_alert_manager()
    return {"alerts": manager.get_recent_alerts()}


@app.post("/alerts/evaluate")
async def evaluate_alerts(user: dict = Depends(get_current_user)):
    """Evaluate alert rules against current metrics."""
    collector = get_metrics_collector()
    manager = get_alert_manager()
    metrics = collector.get_json_metrics()
    new_alerts = manager.evaluate(metrics)
    return {
        "new_alerts": new_alerts,
        "metrics_snapshot": metrics,
    }


# Add request timing middleware
@app.middleware("http")
async def add_timing_header(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    duration_ms = int((time.time() - start) * 1000)
    response.headers["X-Response-Time-Ms"] = str(duration_ms)

    # Record metrics
    collector = get_metrics_collector()
    collector.set_gauge("http_request_duration_ms", {
        "path": request.url.path,
        "method": request.method,
    }, duration_ms)
    collector.increment_counter("http_requests_total", {
        "path": request.url.path,
        "method": request.method,
        "status": str(response.status_code),
    })

    return response


# API Documentation Schema
@app.get("/openapi.json")
async def get_openapi_schema():
    """Extended OpenAPI schema with all endpoints documented."""
    return {
        "openapi": "3.0.0",
        "info": {
            "title": "LeadClose AI API",
            "version": "1.0.0",
            "description": "Autonomous Lead-to-Close AI Agent Platform",
            "contact": {"name": "API Support", "email": "support@leadclose.ai"},
        },
        "servers": [
            {"url": "/", "description": "Current server"},
        ],
        "paths": {
            "/health": {
                "get": {
                    "summary": "Basic health check",
                    "responses": {"200": {"description": "Healthy"}},
                }
            },
            "/health/detailed": {
                "get": {
                    "summary": "Detailed health with component checks",
                    "tags": ["Health"],
                    "responses": {
                        "200": {
                            "description": "System health status",
                            "content": {
                                "application/json": {
                                    "schema": {
                                        "type": "object",
                                        "properties": {
                                            "status": {"type": "string"},
                                            "checks": {"type": "array"},
                                            "uptime_seconds": {"type": "integer"},
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            "/metrics": {
                "get": {
                    "summary": "Prometheus metrics",
                    "tags": ["Metrics"],
                    "responses": {"200": {"description": "Prometheus text format"}}
                }
            },
            "/leads/score": {
                "post": {
                    "summary": "Score a lead using ML model",
                    "tags": ["AI"],
                    "requestBody": {
                        "content": {
                            "application/json": {
                                "schema": {"$ref": "#/components/schemas/LeadScoreRequest"}
                            }
                        }
                    },
                    "responses": {
                        "200": {
                            "description": "Lead score result",
                            "content": {
                                "application/json": {
                                    "schema": {"$ref": "#/components/schemas/LeadScoreResponse"}
                                }
                            }
                        }
                    }
                }
            },
            "/agents/pipeline/new-lead": {
                "post": {
                    "summary": "Execute new lead pipeline",
                    "description": "Enrich -> Score -> Draft Email -> CRM Sync",
                    "tags": ["Agents"],
                    "requestBody": {
                        "content": {
                            "application/json": {
                                "schema": {"$ref": "#/components/schemas/NewLeadPipelineRequest"}
                            }
                        }
                    },
                    "responses": {
                        "200": {"description": "Pipeline execution result"}
                    }
                }
            },
            "/agents/pipeline/reply": {
                "post": {
                    "summary": "Process reply from lead",
                    "tags": ["Agents"],
                    "responses": {"200": {"description": "Reply analysis"}}
                }
            },
            "/agents/pipeline/call-analysis": {
                "post": {
                    "summary": "Analyze completed call",
                    "tags": ["Agents"],
                    "responses": {"200": {"description": "Call analysis"}}
                }
            },
            "/agents/status": {
                "get": {
                    "summary": "Get agent system status",
                    "tags": ["Agents"],
                }
            },
        },
        "components": {
            "schemas": {
                "LeadScoreRequest": {
                    "type": "object",
                    "properties": {
                        "lead_id": {"type": "string"},
                        "lead_score": {"type": "number"},
                        "email_open_rate": {"type": "number"},
                        "industry": {"type": "string"},
                    }
                },
                "LeadScoreResponse": {
                    "type": "object",
                    "properties": {
                        "lead_id": {"type": "string"},
                        "score": {"type": "integer"},
                        "status": {"type": "string"},
                        "reply_probability": {"type": "number"},
                        "priority": {"type": "string"},
                    }
                },
                "NewLeadPipelineRequest": {
                    "type": "object",
                    "properties": {
                        "lead_id": {"type": "string"},
                        "lead_name": {"type": "string"},
                        "email": {"type": "string"},
                        "company": {"type": "string"},
                    },
                    "required": ["lead_id", "lead_name", "email", "company"]
                }
            }
        },
        "tags": [
            {"name": "Health", "description": "System health monitoring"},
            {"name": "Metrics", "description": "Prometheus and JSON metrics"},
            {"name": "AI", "description": "AI and ML endpoints"},
            {"name": "Agents", "description": "Autonomous agent orchestration"},
            {"name": "Email", "description": "Email automation"},
            {"name": "CRM", "description": "CRM integration"},
        ]
    }
