# Extraction and API changes

After editing `app/models.py`, run `pnpm gen:types` from the repository root.
Commit both `openapi.json` and `frontend/src/generated/api.d.ts` when they change.
Edit friendly aliases in `frontend/src/types.ts` by hand and leave the generated
declarations to the generator.

Pydantic defines the schema in Claude’s system prompt and validates FastAPI
requests and responses. The generator imports the app in stub mode to export
OpenAPI without credentials, then runs openapi-typescript.

## Live editor

Vite proxies `/extract` and `/health` to port 8000. `LiveExtractor.tsx` accepts
pasted text, text uploads and the sample NDA. `api.ts` surfaces FastAPI error
details. Both the editor and the static demo render through `Analysis.tsx`.

In `app/extractor.py`, keep missing facts null and risk quotes verbatim.
Preserve checks for uncapped liability, non-mutual obligations, automatic
renewal, long confidentiality or non-compete periods and broad IP assignment.
Strip Markdown fences before validation. On a validation error, send the
error back to Claude for one corrective retry and report it in `retried`.
A second failure stops extraction.

`CLAUDE_MODEL` overrides the default model. Use `STUB_MODE=1` for the canned
response when testing offline. See [local setup](../../README.md#run-the-live-editor-locally).
