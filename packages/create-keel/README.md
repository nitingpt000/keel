# create-keel

Scaffold a new [Keel](https://github.com/nitingpt000/keel) app in one command.

```bash
# npm
npm create keel@latest my-app

# pnpm
pnpm create keel my-app

# yarn
yarn create keel my-app

# bun
bun create keel my-app
```

This is a thin wrapper around `keel create` — it forwards every argument and
flag to the same scaffolding flow. Run it with no name for the interactive
prompts, or pass flags to go non-interactive:

```bash
npm create keel@latest my-app -- --framework vite-react --ai cursor --yes
```

| Flag | Values |
| --- | --- |
| `--framework` | `vite-react` \| `next` \| `remix` \| `astro` |
| `--ai` | `claude` \| `cursor` \| `agnostic` \| `none` |
| `--ci` | `github` \| `gitlab` \| `azure` |
| `--deploy` | `s3-cloudfront` \| `vercel` \| `netlify` \| `cloudflare` \| `k8s` \| `none` |
| `--yes` | accept defaults for every prompt |
| `--dry-run` | preview changes without writing |

After scaffolding:

```bash
cd my-app
pnpm install
pnpm dev
keel check   # run every local gate (same as CI)
```

See the [Keel README](https://github.com/nitingpt000/keel#readme) for what gets
generated and how one `fe.config.ts` drives CI gates and AI guardrails together.

## License

[Apache-2.0](https://github.com/nitingpt000/keel/blob/main/LICENSE)
