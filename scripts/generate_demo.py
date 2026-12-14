"""Refresh one saved analysis with Claude or check the demo offline."""

import argparse
import hashlib
import json
import os
from pathlib import Path

from pydantic import ValidationError

from app.main import extract_contract
from app.models import ExtractRequest, ExtractResponse

ROOT = Path(__file__).resolve().parents[1]
SAMPLES = ROOT / "samples"
GENERATED = ROOT / "frontend/src/generated"
CATALOG = json.loads((SAMPLES / "index.json").read_text(encoding="utf-8"))


class SavedAnalysis(ExtractResponse):
    source_sha256: str

    def verify_source(self, text: str) -> None:
        if self.source_sha256 != source_digest(text):
            raise ValueError("stale analysis or wrong contract")
        source = " ".join(text.split())
        for flag in self.result.risk_flags:
            if not flag.quote.strip() or " ".join(flag.quote.split()) not in source:
                raise ValueError(f"unmatched quote for {flag.clause_type}")


def source_digest(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def generate_demo(output: Path, sample: str = "sample_nda") -> None:
    # Importing the extractor above also loads STUB_MODE from .env.
    if os.getenv("STUB_MODE") == "1":
        raise SystemExit("Disable STUB_MODE to generate a genuine Claude analysis.")

    source = SAMPLES / f"{sample}.txt"
    text = source.read_text(encoding="utf-8")
    response = extract_contract(ExtractRequest(text=text))
    saved = SavedAnalysis(**response.model_dump(), source_sha256=source_digest(text))
    try:
        saved.verify_source(text)
    except ValueError as error:
        raise SystemExit(f"{sample}: {error}. Kept the existing analysis.") from error
    output.write_text(saved.model_dump_json(indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {output}. Review the metadata and quotes against {source}.")


def check_demo(directory: Path = GENERATED) -> None:
    errors = []
    for sample in CATALOG:
        try:
            text = (SAMPLES / f"{sample}.txt").read_text(encoding="utf-8")
            output = directory / f"{sample}.json"
            if not output.is_file():
                raise ValueError("missing saved analysis")
            try:
                saved = SavedAnalysis.model_validate_json(output.read_bytes(), strict=True)
            except ValidationError as error:
                raise ValueError(f"invalid saved analysis: {error}") from error
            saved.verify_source(text)
        except (OSError, ValueError) as error:
            errors.append(
                f"{sample}: {error}\nRefresh with .venv/bin/python -m scripts.generate_demo {sample}"
            )
    if errors:
        raise SystemExit("\n".join(errors))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--check", action="store_true", help="Validate all saved analyses offline")
    action.add_argument("sample", nargs="?", choices=CATALOG, help="Refresh one sample using Claude")
    args = parser.parse_args()
    if args.check:
        check_demo()
    else:
        generate_demo(GENERATED / f"{args.sample}.json", args.sample)
