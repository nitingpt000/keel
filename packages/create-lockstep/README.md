# create-lockstep

Scaffold a new [Lockstep](https://github.com/nitingpt000/lockstep) app in one command.

```bash
# npm
npm create lockstep@latest my-app

# pnpm
pnpm create lockstep my-app

# yarn
yarn create lockstep my-app

# bun
bun create lockstep my-app
```

This is a thin wrapper around `lockstep create` — it forwards every argument and
flag to the same scaffolding flow. Run it with no name for the interactive
prompts, or pass flags to go non-interactive:

```bash
npm create lockstep@latest my-app -- --framework vite-react --ai cursor --yes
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
lockstep check   # run every local gate (same as CI)
```

See the [Lockstep README](https://github.com/nitingpt000/lockstep#readme) for what gets
generated and how one `fe.config.ts` drives CI gates and AI guardrails together.

## License

[Apache-2.0](https://github.com/nitingpt000/lockstep/blob/main/LICENSE)
