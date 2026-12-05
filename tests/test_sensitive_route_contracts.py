"""Static contract tests for sensitive application routes."""
import ast
from pathlib import Path
import unittest


class SensitiveRouteContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = Path("src/main.py").read_text(encoding="utf-8")
        cls.tree = ast.parse(cls.source)

    def test_diagnostic_routes_require_authenticated_user_dependency(self):
        protected = {
            "db_test",
            "health_detailed",
            "prometheus_metrics",
            "json_metrics",
            "get_alerts",
        }
        functions = {
            node.name: node
            for node in ast.walk(self.tree)
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))
        }
        for name in protected:
            with self.subTest(route=name):
                function = functions[name]
                has_auth_dependency = any(
                    isinstance(default, ast.Call)
                    and isinstance(default.func, ast.Name)
                    and default.func.id == "Depends"
                    and default.args
                    and isinstance(default.args[0], ast.Name)
                    and default.args[0].id == "get_current_user"
                    for default in function.args.defaults
                )
                self.assertTrue(has_auth_dependency, f"{name} must require get_current_user")

    def test_unscoped_redis_helper_routes_are_removed(self):
        self.assertNotIn('"/redis/get/', self.source)
        self.assertNotIn('"/redis/set"', self.source)


if __name__ == "__main__":
    unittest.main()
