# Safe upgrades

The hardest part of a standards tool is changing the standards **after** teams
have adopted them. Lockstep solves this with a change ledger and ownership
classification, so `lockstep upgrade` can refresh what it owns without stepping on
your edits.

## How it works

Every file Lockstep generates is recorded in `.lockstep/ledger.json` with a content hash
and the version that produced it. On upgrade, Lockstep re-runs the managed emitters
(governance, CI, AI, and any capabilities present — **never** the one-time app
scaffold source) and classifies each planned file against the ledger and disk:

| Ownership | Meaning | Default action |
| --- | --- | --- |
| **managed-clean** | Lockstep-owned, unmodified since generated | refreshed |
| **managed-drift** | Lockstep-owned but hand-edited since | **protected** (skipped) |
| **conflict** | your own file sitting at a managed path | **protected** |
| **new** | a managed artifact this version introduces | added |
| **merge** | `package.json` — deep-merged | applied always |

## Running it

```bash
lockstep upgrade --dry-run   # preview the plan: add / update / merge / protect
lockstep upgrade             # apply (asks for confirmation)
lockstep upgrade --yes       # apply without the prompt
lockstep upgrade --force     # also overwrite drifted / your-own files
```

## Why it matters

Change one line in `fe.config.ts` — say coverage `80 → 90` — and `lockstep upgrade`
propagates it to the CI workflow, `CLAUDE.md`, and the write-tests skill together,
**while preserving** any edits you made to those files. Protected files are
listed so you can review and, if you want, re-run with `--force`.

If a repo predates ledger tracking, `lockstep upgrade` only adds genuinely new files
safely; run `lockstep upgrade --force` once to adopt the ledger.
