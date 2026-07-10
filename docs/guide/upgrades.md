# Safe upgrades

The hardest part of a standards tool is changing the standards **after** teams
have adopted them. Keel solves this with a change ledger and ownership
classification, so `keel upgrade` can refresh what it owns without stepping on
your edits.

## How it works

Every file Keel generates is recorded in `.keel/ledger.json` with a content hash
and the version that produced it. On upgrade, Keel re-runs the managed emitters
(governance, CI, AI, and any capabilities present — **never** the one-time app
scaffold source) and classifies each planned file against the ledger and disk:

| Ownership | Meaning | Default action |
| --- | --- | --- |
| **managed-clean** | Keel-owned, unmodified since generated | refreshed |
| **managed-drift** | Keel-owned but hand-edited since | **protected** (skipped) |
| **conflict** | your own file sitting at a managed path | **protected** |
| **new** | a managed artifact this version introduces | added |
| **merge** | `package.json` — deep-merged | applied always |

## Running it

```bash
keel upgrade --dry-run   # preview the plan: add / update / merge / protect
keel upgrade             # apply (asks for confirmation)
keel upgrade --yes       # apply without the prompt
keel upgrade --force     # also overwrite drifted / your-own files
```

## Why it matters

Change one line in `fe.config.ts` — say coverage `80 → 90` — and `keel upgrade`
propagates it to the CI workflow, `CLAUDE.md`, and the write-tests skill together,
**while preserving** any edits you made to those files. Protected files are
listed so you can review and, if you want, re-run with `--force`.

If a repo predates ledger tracking, `keel upgrade` only adds genuinely new files
safely; run `keel upgrade --force` once to adopt the ledger.
