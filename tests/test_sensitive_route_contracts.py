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
                    isinstance(arg, ast.Call)
                    and isinstance(arg.func, ast.Name)
                    and arg.func.id == "Depends"
                    and arg.args
                    and isinstance(arg.args[0], ast.Name)
                    and arg.args[0].id == "get_current_user"
                    for arg in (
                        item.default
                        for item in function.args.args
                        if item.default is not None
                    )
                )
                self.assertTrue(has_auth_dependency, f"{name} must require get_current_user")

    def test_unscoped_redis_helper_routes_are_removed(self):
        self.assertNotIn('"/redis/get/', self.source)
        self.assertNotIn('"/redis/set"', self.source)


if __name__ == "__main__":
    unittest.main()
