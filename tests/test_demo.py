import os
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from app.models import ExtractResponse
from scripts.generate_demo import generate_demo


class DemoTests(unittest.TestCase):
    @patch.dict(os.environ, STUB_MODE="1", ANTHROPIC_API_KEY="")
    def test_stub_mode_cannot_overwrite_a_saved_analysis(self):
        with TemporaryDirectory() as directory:
            output = Path(directory) / "sample_nda.json"
            output.write_text("existing analysis")
            with self.assertRaisesRegex(SystemExit, "STUB_MODE"):
                generate_demo(output)
            self.assertEqual(output.read_text(), "existing analysis")

    def test_saved_analysis_matches_the_mutual_nda(self):
        root = Path(__file__).resolve().parents[1]
        nda = (root / "samples/sample_nda.txt").read_text(encoding="utf-8")
        source = " ".join(nda.split())
        response = ExtractResponse.model_validate_json(
            (root / "frontend/src/generated/sample_nda.json").read_bytes()
        )

        self.assertTrue(response.model.startswith("claude-"))
        result = response.result
        self.assertCountEqual([p.name for p in result.parties], ["Acme Corp", "Beta Ltd"])
        for party in result.parties:
            self.assertIn("disclosing", party.role.lower())
            self.assertIn("receiving", party.role.lower())
        self.assertEqual(result.effective_date, "2026-01-15")
        self.assertTrue(result.auto_renewal)
        self.assertIsNone(result.liability_cap)
        self.assertTrue(result.risk_flags)
        for flag in result.risk_flags:
            self.assertTrue(flag.quote.strip())
            self.assertIn(" ".join(flag.quote.split()), source)
