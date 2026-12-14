import json
import os
import shutil
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from app.models import ExtractResponse
from scripts.generate_demo import check_demo, generate_demo


GENERATED = Path(__file__).resolve().parents[1] / "frontend/src/generated"


class DemoTests(unittest.TestCase):
    @patch.dict(os.environ, STUB_MODE="1", ANTHROPIC_API_KEY="")
    def test_stub_mode_cannot_overwrite_a_saved_analysis(self):
        with TemporaryDirectory() as directory:
            output = Path(directory) / "sample_nda.json"
            output.write_text("existing analysis")
            with self.assertRaisesRegex(SystemExit, "STUB_MODE"):
                generate_demo(output)
            self.assertEqual(output.read_text(), "existing analysis")

    @patch.dict(os.environ, ANTHROPIC_API_KEY="")
    def test_all_saved_analyses_are_current(self):
        check_demo()

    def test_missing_analysis_identifies_the_sample_and_refresh_command(self):
        with TemporaryDirectory() as directory:
            with self.assertRaises(SystemExit) as failure:
                check_demo(Path(directory))
            self.assertIn("cloud_city_hosting_agreement: missing", str(failure.exception))
            self.assertIn("scripts.generate_demo cloud_city_hosting_agreement", str(failure.exception))

    def test_invalid_analysis_reports_a_schema_error(self):
        with TemporaryDirectory() as directory:
            output = Path(directory) / "sample_nda.json"
            saved = json.loads((GENERATED / output.name).read_bytes())
            saved["result"]["risk_flags"][0]["risk_level"] = "urgent"
            output.write_text(json.dumps(saved))
            with self.assertRaisesRegex(SystemExit, "sample_nda: invalid saved analysis"):
                check_demo(Path(directory))

    def test_swapped_analysis_reports_stale_contract(self):
        with TemporaryDirectory() as directory:
            shutil.copy(GENERATED / "sample_nda.json", Path(directory) / "headmaster_services_agreement.json")
            with self.assertRaisesRegex(SystemExit, "headmaster_services_agreement: stale"):
                check_demo(Path(directory))

    def test_older_source_is_stale_even_when_the_quotes_still_match(self):
        with TemporaryDirectory() as directory:
            saved = json.loads((GENERATED / "sample_nda.json").read_bytes())
            saved["source_sha256"] = "0" * 64
            (Path(directory) / "sample_nda.json").write_text(json.dumps(saved))
            with self.assertRaisesRegex(SystemExit, "sample_nda: stale"):
                check_demo(Path(directory))

    def test_non_verbatim_quote_is_rejected(self):
        with TemporaryDirectory() as directory:
            saved = json.loads((GENERATED / "sample_nda.json").read_bytes())
            saved["result"]["risk_flags"][0]["quote"] = "each party ... all damages"
            (Path(directory) / "sample_nda.json").write_text(json.dumps(saved))
            with self.assertRaisesRegex(SystemExit, "sample_nda: unmatched quote"):
                check_demo(Path(directory))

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
