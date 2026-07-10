# Contributing to Lockstep

Thanks for your interest in improving Lockstep! Lockstep is an enterprise
frontend-lifecycle CLI where **one policy definition (`fe.config.ts`) drives both
the CI gates and the AI assistant's guardrails** so they can't diverge. Keep that
single-source-of-truth principle in mind when proposing changes.

## Prerequisites

- **Node.js ≥ 20**
- **pnpm** (via Corepack: `corepack enable`)

## Getting started

```bash
git clone https://github.com/nitingpt000/lockstep.git
cd lockstep
pnpm install
pnpm build       # build all packages (Turborepo)
pnpm test        # run the full unit-test suite
```

## Repository layout

Lockstep is a pnpm + Turborepo monorepo:

| Package | Responsibility |
| --- | --- |
| `@lockstep/core` | Zod config schema, `resolveConfig`, policy set, `ChangeManifest`, ledger |
| `@lockstep/blueprints` | App scaffold + governance emitters |
| `@lockstep/capabilities` | `lockstep add` modifiers (eslint, prettier, changesets, lefthook) |
| `@lockstep/ci-github` | GitHub Actions reusable-workflow emitter |
| `@lockstep/ai-claude` | Claude Code emitter (CLAUDE.md, skills, subagents, hooks) |
| `@lockstep/ai-cursor` | Cursor emitter (`.cursor/rules/*.mdc`) |
| `@lockstep/cli` | The `lockstep` binary (commander + clack) |

## Development workflow

1. **Branch** off `main` (`feat/…`, `fix/…`, `docs/…`, `chore/…`).
2. Make your change. Emitter output must stay **derived from the resolved config**
   — never hardcode what a policy should produce.
3. **Add/adjust tests.** Every package uses Vitest; emitters assert on the planned
   `ChangeManifest`. Run `pnpm test`, `pnpm typecheck`, and `pnpm lint`.
4. **End-to-end check** (optional but encouraged for CLI-facing changes):
   `bash scripts/qa-e2e.sh` scaffolds and installs a real app and asserts on
   behavior across every command.
5. **Add a changeset** describing user-facing changes:
   ```bash
   pnpm changeset
   ```
   Pick the affected packages and a semver bump (patch/minor/major).

## Commit conventions

We use [Conventional Commits](https://www.conventionalcommits.org/):
`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:` — with an optional scope,
e.g. `feat(ai): add Cursor adapter`.

## Opening a pull request

- Keep PRs focused; one logical change per PR.
- Ensure `pnpm build`, `pnpm typecheck`, `pnpm lint`, and `pnpm test` pass.
- Include a changeset if the change is user-facing.
- Fill in the PR template.

## Reporting bugs / requesting features

Use the [issue templates](https://github.com/nitingpt000/lockstep/issues/new/choose).
For security issues, **do not** open a public issue — see [SECURITY.md](SECURITY.md).

## License

By contributing, you agree that your contributions will be licensed under the
[Apache License 2.0](LICENSE).
