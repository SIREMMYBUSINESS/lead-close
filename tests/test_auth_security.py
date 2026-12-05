"""Regression tests for authentication fail-closed behavior."""
import unittest
from unittest.mock import patch

from fastapi import HTTPException

from src.auth import dependencies


class AuthenticationSecurityTests(unittest.TestCase):
    def test_missing_auth0_configuration_fails_closed(self):
        with patch.object(dependencies, "AUTH_DISABLED", False), \
             patch.object(dependencies, "AUTH0_DOMAIN", ""), \
             patch.object(dependencies, "AUTH0_AUDIENCE", ""):
            with self.assertRaises(HTTPException) as raised:
                dependencies.verify_jwt("not-a-real-token")
        self.assertEqual(raised.exception.status_code, 401)

    def test_explicit_development_bypass_returns_dev_identity(self):
        with patch.object(dependencies, "AUTH_DISABLED", True):
            self.assertEqual(
                dependencies.verify_jwt("unused"),
                {"sub": "dev-user", "scope": ""},
            )

    def test_production_and_unspecified_environment_reject_auth_bypass(self):
        for environment in ("production", "staging", ""):
            with self.subTest(environment=environment):
                with self.assertRaises(RuntimeError):
                    dependencies.validate_auth_settings(True, environment)

    def test_bypass_requires_an_explicit_true_value(self):
        self.assertFalse(dependencies.auth_disabled_from_env(None))
        self.assertFalse(dependencies.auth_disabled_from_env("false"))
        self.assertTrue(dependencies.auth_disabled_from_env("true"))


if __name__ == "__main__":
    unittest.main()
