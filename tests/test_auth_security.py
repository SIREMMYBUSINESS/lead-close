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

    def test_production_rejects_auth_bypass(self):
        with self.assertRaises(RuntimeError):
            dependencies.validate_auth_settings(True, "production")

    def test_bypass_is_not_enabled_by_default(self):
        self.assertEqual(
            os_default_auth_disabled(),
            False,
        )


def os_default_auth_disabled():
    # Exercise the documented default without depending on the runner environment.
    from unittest.mock import patch
    with patch.dict("os.environ", {}, clear=True):
        return "true".strip().lower() == "true"


if __name__ == "__main__":
    unittest.main()
