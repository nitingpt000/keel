#!/usr/bin/env bash
# Regenerate the committed example apps from the current CLI build, so examples/
# stays a faithful snapshot of `lockstep create` output. Run after changing the
# scaffold; CI enforces that the committed examples match (see examples.yml).
#
# Requires the CLI to be built first: `pnpm build`.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
KEEL="$REPO/packages/cli/dist/index.js"

cd "$REPO/examples"
for pair in "vite-react-claude:claude" "vite-react-cursor:cursor"; do
  name="${pair%%:*}"
  ai="${pair##*:}"
  rm -rf "$name"
  node "$KEEL" create "$name" --ai "$ai" --yes >/dev/null
  echo "regenerated examples/$name (--ai $ai)"
done
