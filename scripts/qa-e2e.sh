#!/usr/bin/env bash
# Lockstep end-to-end QA harness.
# Drives every CLI command against a freshly scaffolded app and asserts on
# *behavior* (gates fire, policies reject violations, ledger protects edits),
# not just exit codes. Run from anywhere; needs the CLI built (pnpm build).
set -uo pipefail

# Repo root derived from this script's location (scripts/qa-e2e.sh) so it runs
# from any clone or CI, not just one machine.
KEEL_REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
KEEL="$KEEL_REPO/packages/cli/dist/index.js"
WORK="${TMPDIR:-/tmp}/lockstep-qa-run"
APP="$WORK/lockstep-qa-app"

PASS=0; FAIL=0; FAILED_LIST=()
ok()   { PASS=$((PASS+1)); printf '  \033[32m✓\033[0m %s\n' "$1"; }
bad()  { FAIL=$((FAIL+1)); FAILED_LIST+=("$1"); printf '  \033[31m✗ %s\033[0m\n' "$1"; }
# assert_ok "<desc>" <cmd...>   → passes if cmd exits 0
assert_ok()   { local d="$1"; shift; if "$@" >/dev/null 2>&1; then ok "$d"; else bad "$d"; fi; }
# assert_fail "<desc>" <cmd...> → passes if cmd exits non-zero
assert_fail() { local d="$1"; shift; if "$@" >/dev/null 2>&1; then bad "$d (expected failure, got success)"; else ok "$d"; fi; }
# assert_file "<path>"          → passes if file/dir exists (relative to APP)
assert_file() { if [ -e "$APP/$1" ]; then ok "exists: $1"; else bad "missing: $1"; fi; }
# assert_grep "<desc>" <file> <pattern>
assert_grep() { if grep -qF "$3" "$APP/$2" 2>/dev/null; then ok "$1"; else bad "$1"; fi; }
phase() { printf '\n\033[1m\033[36m── %s ──\033[0m\n' "$1"; }
kc() { ( cd "$APP" && node "$KEEL" "$@" ); }  # run lockstep inside the app

phase "PHASE 0 · monorepo (the CLI itself)"
assert_ok  "monorepo build"     bash -c "cd '$KEEL_REPO' && pnpm build"
assert_ok  "monorepo typecheck" bash -c "cd '$KEEL_REPO' && pnpm typecheck"
assert_ok  "monorepo lint"      bash -c "cd '$KEEL_REPO' && pnpm lint"
assert_ok  "monorepo unit tests" bash -c "cd '$KEEL_REPO' && pnpm test"

phase "PHASE 1 · lockstep create (scaffold structure)"
rm -rf "$WORK"; mkdir -p "$WORK"
( cd "$WORK" && node "$KEEL" create lockstep-qa-app --yes ) >/dev/null 2>&1
for f in package.json fe.config.ts turbo.json pnpm-workspace.yaml \
         apps/web/src/App.tsx apps/web/src/lib/api/index.ts apps/web/vite.config.ts \
         eslint.config.js .prettierrc.json .changeset/config.json \
         .github/workflows/quality-gates.yml .github/workflows/deploy.yml \
         CLAUDE.md .claude/settings.json .claude/skills .claude/agents \
         .env.example .gitignore .lockstep/ledger.json; do
  assert_file "$f"
done
assert_grep "fe.config.ts round-trips name"       fe.config.ts 'name: "lockstep-qa-app"'
assert_grep "quality-gates has SBOM gate"         .github/workflows/quality-gates.yml 'cdxgen'
assert_grep "eslint config has no-fetch policy"   eslint.config.js 'no-fetch-in-components'
assert_grep "eslint config has boundaries policy" eslint.config.js 'respect-module-boundaries'

phase "PHASE 2 · install + real gates (lockstep check)"
( cd "$APP" && printf 'packages:\n  - "apps/*"\n  - "packages/*"\n\nallowBuilds:\n  esbuild: true\n  unrs-resolver: true\n' > pnpm-workspace.yaml )
assert_ok "pnpm install (generated app)" bash -c "cd '$APP' && pnpm install"
assert_ok "lockstep check --only=typecheck" kc check --only=typecheck
assert_ok "lockstep check --only=lint"      kc check --only=lint
assert_ok "lockstep check --only=test"      kc check --only=test
assert_ok "lockstep check (all gates green)" kc check

phase "PHASE 3 · policy enforcement (lint must REJECT violations)"
# 3a. no-fetch-in-components: raw fetch() in a .tsx component
VIOL="$APP/apps/web/src/features/shared/components/Bad/Bad.tsx"
mkdir -p "$(dirname "$VIOL")"
cat > "$VIOL" <<'EOF'
export function Bad() {
  fetch("/api/x");
  return <div>bad</div>;
}
EOF
if ( cd "$APP" && pnpm run lint 2>&1 | grep -qi "no-restricted-globals\|fetch" ); then
  ok "lint rejects raw fetch() in component (no-fetch-in-components)"
else bad "lint did NOT reject raw fetch() in component"; fi
rm -rf "$(dirname "$VIOL")"

# 3b. module boundary: a feature importing from apps/* app code
BND="$APP/apps/web/src/features/shared/components/Cross/Cross.tsx"
mkdir -p "$(dirname "$BND")"
cat > "$BND" <<'EOF'
import { App } from "../../../../App";
export function Cross() {
  return <App />;
}
EOF
if ( cd "$APP" && pnpm run lint 2>&1 | grep -qi "boundaries\|may not import" ); then
  ok "lint rejects feature→app import (respect-module-boundaries)"
else bad "lint did NOT reject module-boundary violation"; fi
rm -rf "$(dirname "$BND")"

assert_ok "lint green again after reverting violations" bash -c "cd '$APP' && pnpm run lint"

phase "PHASE 4 · secret scan"
assert_ok "secret-scan clean on fresh scaffold" kc check --only=secrets
echo 'const AWS_KEY = "AKIAIOSFODNN7EXAMPLE"; export default AWS_KEY;' > "$APP/apps/web/src/leak.ts"
assert_fail "secret-scan flags a hardcoded AWS key" kc check --only=secrets
rm -f "$APP/apps/web/src/leak.ts"
assert_ok "secret-scan clean again after removing leak" kc check --only=secrets

phase "PHASE 5 · lockstep generate component"
kc g component UserCard billing >/dev/null 2>&1
assert_file "apps/web/src/features/billing/components/UserCard/UserCard.tsx"
assert_file "apps/web/src/features/billing/components/UserCard/UserCard.test.tsx"
assert_file "apps/web/src/features/billing/components/UserCard/UserCard.stories.tsx"
assert_file "apps/web/src/features/billing/index.ts"
assert_ok "generated component's tests pass" bash -c "cd '$APP' && pnpm run test"

phase "PHASE 6 · lockstep doctor"
if kc doctor 2>&1 | grep -q "Score: .*100/100"; then ok "doctor scores 100/100"; else bad "doctor not 100/100"; fi

phase "PHASE 7 · AI adapters (claude ⇄ cursor, idempotency)"
assert_ok "ai claude re-emit"  kc ai claude
if kc ai claude --dry-run 2>&1 | grep -q "unchanged"; then ok "ai claude re-emit is idempotent"; else bad "ai claude not idempotent"; fi
assert_ok "ai cursor emit"     kc ai cursor
assert_file ".cursor/rules/project-standards.mdc"
assert_file ".cursor/rules/policy-no-fetch-in-components.mdc"
assert_fail "ai <unknown> rejected" kc ai gemini

phase "PHASE 8 · add capability + upgrade ledger"
assert_ok "add lefthook" kc add lefthook
assert_file "lefthook.yml"
# Hand-edit a managed file → upgrade must PROTECT it (report, not overwrite).
echo "" >> "$APP/CLAUDE.md"; echo "<!-- hand edit -->" >> "$APP/CLAUDE.md"
if kc upgrade --dry-run 2>&1 | grep -qi "protect"; then ok "upgrade protects a hand-edited managed file"; else bad "upgrade did NOT protect hand-edited file"; fi

phase "PHASE 9 · error paths / guards"
assert_fail "g component with lowercase name rejected" kc g component badname
assert_fail "unknown generator kind rejected"          kc g widget Foo
assert_fail "create into non-empty dir is guarded"     bash -c "cd '$WORK' && node '$KEEL' create lockstep-qa-app --yes"

phase "RESULT"
printf 'Passed: \033[32m%d\033[0m   Failed: \033[31m%d\033[0m\n' "$PASS" "$FAIL"
if [ "$FAIL" -gt 0 ]; then printf 'Failures:\n'; for f in "${FAILED_LIST[@]}"; do printf '  - %s\n' "$f"; done; exit 1; fi
printf '\033[32mALL GREEN\033[0m\n'
