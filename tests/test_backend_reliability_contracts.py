"""Phase 2 regression tests for API reliability contracts."""
import ast
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]


class BackendReliabilityContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = (ROOT / "src/main.py").read_text(encoding="utf-8")
        cls.tree = ast.parse(cls.source)

    def test_server_entrypoint_runs_after_route_registration(self):
        guard = self.source.index('if __name__ == "__main__":')
        last_router = self.source.index("app.include_router(sprint6_router)")
        self.assertGreater(guard, last_router)

    def test_schema_creation_is_not_attempted_during_import(self):
        self.assertNotIn("Base.metadata.create_all", self.source)

    def test_custom_openapi_route_does_not_shadow_fastapi_schema(self):
        self.assertNotIn('@app.get("/openapi.json")', self.source)

    def test_cors_origins_are_environment_configured(self):
        self.assertIn('os.getenv("FRONTEND_ORIGINS", "")', self.source)
        self.assertIn('os.getenv("ENV", "production")', self.source)
        self.assertNotIn("startling-vacherin", self.source)
        self.assertNotIn("local-credentialless.webcontainer-api.io", self.source)

    def test_prediction_input_is_bounded_to_model_shape(self):
        node = next(
            n for n in ast.walk(self.tree)
            if isinstance(n, ast.ClassDef) and n.name == "PredictionInput"
        )
        source = ast.get_source_segment(self.source, node)
        self.assertIn("min_length=10", source)
        self.assertIn("max_length=10", source)

    def test_lead_score_inputs_have_numeric_bounds(self):
        node = next(
            n for n in ast.walk(self.tree)
            if isinstance(n, ast.ClassDef) and n.name == "LeadScoreRequest"
        )
        source = ast.get_source_segment(self.source, node)
        self.assertIn("ge=0", source)
        self.assertIn("le=100", source)
        self.assertIn("allow_inf_nan=False", source)

    def test_alembic_paths_match_repository_layout(self):
        config = (ROOT / "alembic.ini").read_text(encoding="utf-8")
        self.assertIn("script_location = Alembic", config)
        self.assertIn("version_locations = Alembic/Versions", config)

    def test_prediction_table_has_an_explicit_migration(self):
        migration = ROOT / "Alembic/Versions/0002_predictions.py"
        self.assertTrue(migration.is_file())
        source = migration.read_text(encoding="utf-8")
        self.assertIn('down_revision = "0001"', source)
        self.assertIn('"predictions"', source)


if __name__ == "__main__":
    unittest.main()
