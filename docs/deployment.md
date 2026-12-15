# Deploy the [public demo](https://clause-extractor.t-bendet.com/)

Run from the repository root with Python, Node.js 22.12.0 or later and pnpm. No Anthropic key,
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

pnpm test:worker                # build and check local Workers Static Assets on port 8788
pnpm exec wrangler deploy --dry-run
pnpm exec wrangler login        # once, with access to the t-bendet.com zone
pnpm deploy:demo                # local checks, publish and production checks
```

## Verify a release

Use a clean checkout of the intended revision. `pnpm build:demo` checks the
[saved samples](../README.md#maintain-the-samples) offline, typechecks, builds
the site and copies [the header rules](../frontend/_headers). The standalone
frontend build clears that file.

`pnpm deploy:demo` tests locally, publishes with [Wrangler](../wrangler.jsonc)
and checks the same files over HTTPS. Record the Git commit and Worker
version together. If the production checks fail, the release is already live.
Run `TEST_PRODUCTION=1 pnpm test:worker` from the deployed revision to rebuild
and retry without publishing. Check DNS and compare the deployed revision
before investigating an asset mismatch.

## Routing and headers

In the Cloudflare dashboard for `t-bendet.com`, open Rules → Redirect Rules.
Keep the single wildcard rule **Enforce HTTPS for the contract clause demo**
enabled. Match `http://clause-extractor.t-bendet.com/*`, redirect to
`https://clause-extractor.t-bendet.com/${1}` with status 308 and preserve
the query string. This rule lives outside Wrangler and applies only to the
demo hostname. The production suite checks it without following redirects.

HTML revalidates on each visit. Hashed CSS, JavaScript and the SVG icon are
immutable for a year. [Cloudflare’s no-transform setting](https://developers.cloudflare.com/web-analytics/get-started/)
prevents analytics injection. The content security policy allows same-origin
styles, scripts and images and blocks framing and outbound API calls.

## Rollback

Run `pnpm exec wrangler deployments list` and identify the last known good
version of `contract-clause-demo`. Run `pnpm exec wrangler rollback <version-id>`
and confirm the target. Rebuild the matching Git revision in a clean checkout
and run `TEST_PRODUCTION=1 pnpm test:worker` there. Check the domain
separately if routing changed. [Version rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
does not restore DNS settings.

## Launch verification · 2026-12-15

Commit `5adbf95` deployed as Worker version `b9c64b01-bd66-4ad8-83b6-e07e6b294307`.
HTTP returned 308 with the path and query intact. The HTML, JS, CSS and SVG
matched the build over HTTPS and passed their cache checks. CSP, DENY, nosniff
and no-referrer passed. GET /health, GET and POST /extract and probes for
project files returned 404. Chromium at 1280×800 and 360×740 exercised all
five samples, keyboard controls, highlighting, JSON display and clipboard,
the disclosure, architecture explanation and GitHub link. The repository
returned 200. No extraction or model requests occurred. The local resolver
returned NXDOMAIN during automatic verification, so the five checks passed on retry
using public DNS. The retry
used the address reported by both Cloudflare and Google public DNS with
the original hostname and TLS verification enabled.
