"""Refresh the saved NDA analysis with one live extraction from the repo root."""

import os
from pathlib import Path

from app.main import extract_contract
from app.models import ExtractRequest

ROOT = Path(__file__).resolve().parents[1]


def generate_demo(output: Path) -> None:
    # Importing the extractor above also loads STUB_MODE from .env.
    if os.getenv("STUB_MODE") == "1":
        raise SystemExit("Disable STUB_MODE to generate a genuine Claude analysis.")

    text = (ROOT / "samples/sample_nda.txt").read_text(encoding="utf-8")
    response = extract_contract(ExtractRequest(text=text))
    output.write_text(response.model_dump_json(indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {output}. Review the metadata and quotes against samples/sample_nda.txt.")


if __name__ == "__main__":
    generate_demo(ROOT / "frontend/src/generated/sample_nda.json")
