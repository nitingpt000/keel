# Core Concepts

## The policy set

A **policy** is a single named rule. It's the atom Lockstep is built on:

```ts
{
  id: "no-fetch-in-components",
  statement: "Never call `fetch` directly in a component — use the typed API client in `src/lib/api`.",
  rationale: "Centralizes error handling, auth, and retries; keeps components testable.",
  severity: "error",
  eslintRule: "no-restricted-globals",
  globs: ["**/*.tsx"],
}
```

Lockstep ships a `DEFAULT_POLICIES` set (no-fetch-in-components, respect-module-boundaries,
no-secret-values-in-code, colocate-tests-and-stories). Orgs extend it via
`standards.policies` in `fe.config.ts`.

## One policy, many emitters

The payoff is that every consumer reads the **same** `PolicyRule[]`:

| Emitter | What the policy becomes |
| --- | --- |
| ESLint | a real, failing lint rule (when it has an `eslintRule` mapping) |
| CI | a gate that blocks the merge |
| Claude Code | a line in `CLAUDE.md` + the security subagent's skill |
| Cursor | a scoped `.cursor/rules/policy-<id>.mdc` file |
| Governance | a bullet in `CONTRIBUTING.md` |

Because they're all generated from one array, the AI's guardrails and the CI
gates are provably in lockstep. That's the [single source of truth](/guide/what-is-lockstep).

## `fe.config.ts`, resolved

Your config is the input; Lockstep **resolves** it — layering presets, then your
config, then CLI overrides (last wins) — and fills every default via a Zod schema.
Policy arrays are the one exception to "last wins": they **concatenate and dedupe
by id**, so an org preset's rules and a repo's local rules both survive.

See the full [configuration reference](/reference/config).

## The change manifest

Emitters never write files directly. They queue writes onto a shared
**ChangeManifest**, and the CLI decides whether to preview (`--dry-run`) or apply.
This is why every command supports a dry run and why output is consistent across
`create`, `add`, `ai`, `ci`, and `upgrade`.

## The change ledger & ownership

Lockstep records a content hash for every file it generates in `.lockstep/ledger.json`.
On `lockstep upgrade`, each managed file is classified against the ledger and disk:

| Ownership | Meaning | Action |
| --- | --- | --- |
| **managed-clean** | Lockstep-owned, unmodified since generated | refreshed |
| **managed-drift** | Lockstep-owned but hand-edited | protected (skipped unless `--force`) |
| **conflict** | your own file at a managed path | protected |
| **new** | a managed artifact this version introduces | added |
| **merge** | `package.json` — deep-merged, never clobbered | applied always |

This is what makes upgrades safe — see [Safe upgrades](/guide/upgrades).

## Generators over hand-rolling

`lockstep g component` emits source + colocated test + story + barrel export that
already pass the gates. The same generator backs the `new-component` AI skill, so
the assistant's output matches human output. Prefer generators — they can't
produce code the pipeline rejects.
