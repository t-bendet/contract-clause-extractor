# Contract Clause Extractor

A full-stack app that extracts structured metadata and risk flags from
contracts. Backend: FastAPI + Claude, with LLM output validated by Pydantic
models (the Python equivalent of Zod schemas). Frontend: React + TypeScript
(Vite), with types mirroring the Pydantic models on the other side of the wire.

Built in an evening with Claude Code as a hands-on exercise in the
FastAPI / Pydantic / LLM stack.

## How it works

```
React UI (paste / upload) ──> POST /extract ──> Claude (strict JSON prompt)
                                        │
                              Pydantic validation
                                        │
                     fail? ──> retry once, feeding the
                               validation error back to the model
                                        │
                              structured JSON response
```

Design notes:

- **Pydantic as the LLM contract.** The JSON schema sent to the model is
  generated from the same Pydantic models that validate the response —
  one source of truth (`app/models.py`).
- **Self-correcting retry.** If validation fails, the validation error is fed
  back to the model for one retry. The response reports `retried: true` so
  callers can monitor how often this happens.
- **Nulls over guesses.** The prompt forbids inferring values not stated in
  the contract.

Known simplifications (deliberate, it's an evening project): plain text input
only (no PDF parsing), no eval suite, no auth/rate limiting, single-document
extraction (no chunking for contracts beyond the context window).

## Try the static demo

[Open the public demo](https://clause-extractor.t-bendet.com/).
Choose from five fictional contracts to read each document alongside its saved
Claude analysis. Building and browsing the demo require no API key or backend.

```bash
pnpm --dir frontend install
pnpm --dir frontend build
pnpm --dir frontend preview
```

Serve `frontend/dist/` on any static host. The selector uses the names and
descriptions in `samples/index.json`. Each key names a contract in `samples/`
and its saved response in `frontend/src/generated/`.

After Python setup, check all saved responses offline from the repo root.
The check validates the response schema and compares the source text with
the SHA-256 digest recorded at extraction time.

```bash
.venv/bin/python -m scripts.generate_demo --check
```

To refresh one contract, disable `STUB_MODE`, configure the API key and pass
the filename without `.txt`. This is the paid step. It calls Claude and replaces the saved
analysis for that sample. Review the parties, metadata, quotes and rationales
against the source before committing.

```bash
.venv/bin/python -m scripts.generate_demo cloud_city_hosting_agreement
```

## Publish the demo

Run from the repository root with Python, Node and pnpm. No Anthropic key,
`.env`, API server or container is needed. Only the five reviewed pairs in
`frontend/src/demoSamples.ts` enter the bundle. Vite skips the public directory.
Wrangler serves only `frontend/dist` on the custom domain, with no Worker
entry point, bindings, preview URLs or workers.dev route.

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
pnpm install --frozen-lockfile
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend exec playwright install chromium --only-shell

pnpm build:demo                 # offline validation, typecheck, Vite and _headers
pnpm test:worker                # local Workers Static Assets on port 8788
pnpm exec wrangler deploy --dry-run
pnpm exec wrangler login        # once, with access to the t-bendet.com zone
pnpm deploy:demo                # rebuild, test locally and publish
TEST_PRODUCTION=1 pnpm test:worker  # compare HTTPS responses with this build
```

Use `pnpm build:demo` again after a standalone frontend build, which clears
`dist`. The [header rules](frontend/_headers) block outbound connections,
framing and inline scripts. [Cloudflare's no-transform setting](https://developers.cloudflare.com/web-analytics/get-started/)
prevents automatic analytics script injection.

### Rollback

Run `pnpm exec wrangler deployments list` and identify the last known good
version of `contract-clause-demo`. Run `pnpm exec wrangler rollback <version-id>`
and confirm the target. Rebuild the matching Git revision in a clean checkout
with `pnpm build:demo` and repeat the production test there. Check the domain
separately if routing changed. [Version rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
does not restore DNS settings.

### Launch verification · 2026-12-15

Version `e82abe01-5bc2-485c-80f0-9347207c601c` served the expected HTML, JS
and CSS over HTTPS. All three matched the local build. CSP, DENY, nosniff
and no-referrer passed. GET /health, GET and POST /extract and probes for
project files returned 404. Chromium at 1280×800 and 360×740 exercised all
five samples, keyboard controls, highlighting, JSON display and clipboard,
the disclosure, architecture explanation and GitHub link. The repository
returned 200. No requests followed the three initial assets. During DNS
propagation the local resolver returned NXDOMAIN, so the production checks
used the address reported by both Cloudflare and Google public DNS with
the original hostname and TLS verification enabled.

## Run the live editor locally

One-time setup, then a single command runs both servers:

```bash
# setup (once)
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pnpm install && pnpm --dir frontend install
cp .env.example .env   # then paste your ANTHROPIC_API_KEY into .env

# run both (backend :8000 + frontend :5173)
pnpm start
```

Open http://localhost:5173.

### Running the servers separately

Backend (terminal 1):

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

export ANTHROPIC_API_KEY=sk-ant-...   # from console.anthropic.com
uvicorn app.main:app --reload
```

Frontend (terminal 2):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — paste a contract, upload a `.txt`, or click
"Load sample NDA". The Vite dev server proxies `/extract` to the backend,
so no CORS setup is needed.

Backend only: http://localhost:8000/docs has the interactive Swagger UI, or:

```bash
python - <<'EOF'
import json, urllib.request
text = open("samples/sample_nda.txt").read()
req = urllib.request.Request(
    "http://localhost:8000/extract",
    data=json.dumps({"text": text}).encode(),
    headers={"Content-Type": "application/json"},
)
print(json.dumps(json.load(urllib.request.urlopen(req)), indent=2))
EOF
```

### Offline mode (no API key)

`STUB_MODE=1 uvicorn app.main:app --reload` returns a canned response —
useful for testing the API plumbing without credentials.

## Verify the demo and editor offline

After installing the Python and frontend dependencies, stop any local API on
port 8000. The browser tests serve the production build first, then start Vite
and FastAPI with `STUB_MODE=1` for the editor.

```bash
pnpm --dir frontend exec playwright install chromium --only-shell  # once
.venv/bin/python -m unittest discover -s tests
pnpm --dir frontend test
```
