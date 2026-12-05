"""Disposable-service runtime smoke tests for the FastAPI application.

The workflow supplies local PostgreSQL and Redis services and applies Alembic
migrations before importing the application. No external credentials are used.
"""
import os
import unittest

# Keep the application in its explicit non-production auth mode without
# enabling the authentication bypass. The workflow supplies local service URLs.
os.environ.setdefault("ENV", "test")
os.environ.setdefault("AUTH_DISABLED", "false")
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/leadtoclose",
)
os.environ.setdefault("REDIS_URL", "redis://localhost:6379/0")
os.environ.setdefault("REDIS_HOST", "localhost")
os.environ.setdefault("REDIS_PORT", "6379")

from fastapi.testclient import TestClient

from src.auth.dependencies import get_current_user
from src.main import app


class ApplicationRuntimeSmokeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides.clear()

    def test_health_reports_postgresql_and_redis_connectivity(self):
        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200, response.text)
        payload = response.json()
        self.assertEqual(payload["status"], "healthy", payload)
        self.assertEqual(payload["db"], "ok", payload)
        self.assertEqual(payload["redis"], "ok", payload)

    def test_protected_endpoint_rejects_missing_bearer_token(self):
        response = self.client.get("/db-test")

        self.assertEqual(response.status_code, 401, response.text)
        self.assertEqual(response.json()["detail"], "Missing bearer token.")

    def test_authenticated_request_can_query_postgresql(self):
        app.dependency_overrides[get_current_user] = lambda: {
            "sub": "runtime-smoke-test-user",
            "scope": "",
        }

        response = self.client.get("/db-test")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["status"], "Database OK")
        self.assertEqual(response.json()["result"], 1)

    def test_authenticated_request_can_read_migrated_predictions_table(self):
        app.dependency_overrides[get_current_user] = lambda: {
            "sub": "runtime-smoke-test-user",
            "scope": "",
        }

        response = self.client.get("/predictions")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), [])

    def test_prediction_rejects_wrong_feature_count(self):
        app.dependency_overrides[get_current_user] = lambda: {
            "sub": "runtime-smoke-test-user",
            "scope": "",
        }

        response = self.client.post("/predict", json={"features": [0.1] * 9})

        self.assertEqual(response.status_code, 422, response.text)


if __name__ == "__main__":
    unittest.main()
