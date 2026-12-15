#!/bin/sh
set -eu

changes=$(git status --porcelain)
if [ -n "$changes" ]; then
  echo "Deploy from a clean checkout so the published build can be reproduced." >&2
  exit 1
fi

TEST_PRODUCTION=0 pnpm test:worker
pnpm exec wrangler deploy
echo "Published $(git rev-parse --short HEAD). Checking the deployed assets and HTTPS redirect."
TEST_PRODUCTION=1 pnpm test:worker:built
