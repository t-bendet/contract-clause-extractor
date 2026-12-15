# Contract Clause Extractor

This portfolio app pairs a static React demo with a local FastAPI and Claude editor.
Keep the scope to single plain-text contracts. Ask before adding PDF parsing,
chunking, an eval suite, authentication or rate limiting.

## Git workflow

1. Before editing, run `git status -sb`. Preserve unrelated work and reuse a branch only when continuing the same change.
2. For each independent change, fetch `origin/main` and create a branch from it. Include the issue number when available (e.g. `feat/3-precomputed-nda-demo` or `docs/branch-workflow`).
3. Confirm the task branch is checked out before committing. Keep implementation and review fixes on that branch. Never commit or push directly to `main`.
4. After verification, push the branch and open or update its PR against `main`. Include `Closes #<number>` when the PR resolves an issue.
5. Merge only with explicit user approval.

## Read only the guidance relevant to the task

- Set up or run the [local editor](README.md#run-the-live-editor-locally) or [run offline tests](README.md#verify-the-demo-and-editor-offline).
- Before changing extraction, prompts, API models or generated types, read [the extraction workflow](docs/agents/extraction.md).
- For sample changes or saved results, follow [the sample workflow](README.md#maintain-the-samples).
- For the public build, Cloudflare configuration, release checks or rollback, read [the deployment guide](docs/deployment.md).
- For issues and specs, use [the GitHub workflow](docs/agents/issue-tracker.md). For triage, read [the label guide](docs/agents/triage-labels.md).
- For domain terminology and design decisions, read [the domain guide](docs/agents/domain.md).
