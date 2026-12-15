#!/bin/sh
set -eu

changes=$(git status --porcelain)
if [ -n "$changes" ]; then
  echo "Deploy from a clean checkout so the published build can be reproduced." >&2
  exit 1
fi

TEST_PRODUCTION=0 pnpm test:worker
if [ "${GITHUB_ACTIONS:-}" = true ]; then
  # A newer merge may have landed while this release was waiting or building.
  commit=$(git rev-parse HEAD)
  main=$(git ls-remote --exit-code origin refs/heads/main)
  if [ "${main%%[[:space:]]*}" != "$commit" ]; then
    echo "::notice::Skipping $commit because main has moved on."
    exit 0
  fi

  # Wrangler writes newline-delimited JSON alongside its normal console output.
  output=$(mktemp)
  trap 'rm -f "$output"' EXIT
  WRANGLER_OUTPUT_FILE_PATH="$output" pnpm exec wrangler deploy
  if ! version=$(jq -er 'select(.type == "deploy") | .version_id // empty' "$output"); then
    echo "::warning::Could not read the published Worker version. See the Wrangler log."
    version=unknown
  fi
  printf 'Published commit **%s** as Worker version **%s**.\n' "$commit" "$version" >> "$GITHUB_STEP_SUMMARY"
else
  pnpm exec wrangler deploy
fi
echo "Published $(git rev-parse --short HEAD). Checking the deployed assets and HTTPS redirect."
TEST_PRODUCTION=1 pnpm test:worker:built
