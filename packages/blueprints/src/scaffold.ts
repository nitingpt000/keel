import type { EmitContext } from "@lockstep/core";

export interface ScaffoldFile {
  path: string;
  contents: string;
  note?: string;
}

const APP_DIR = "apps/web";

/**
 * The Vite + React + Turbo base scaffold (§2, §5.1). Produces a runnable
 * monorepo: root workspace + one app with typed env, a typed API client, and a
 * colocated test + story. Bundle budget and coverage come from the resolved
 * config, so the generated app already satisfies the gates.
 */
export function renderScaffold(ctx: EmitContext): ScaffoldFile[] {
  const { config } = ctx;
  const name = config.name ?? "lockstep-app";
  const budget = config.standards.bundleBudget[APP_DIR] ?? "180kb";

  const files: ScaffoldFile[] = [];
  const add = (path: string, contents: string, note?: string) =>
    files.push({ path, contents, note });

  // ---- root ----
  add(
    "package.json",
    JSON.stringify(
      {
        name,
        version: "0.0.0",
        private: true,
        type: "module",
        engines: { node: ">=20" },
        packageManager: "pnpm@11.9.0",
        scripts: {
          dev: "turbo run dev",
          build: "turbo run build",
          test: "turbo run test",
          lint: "turbo run lint",
          typecheck: "turbo run typecheck",
          // Self-contained so it works right after `pnpm install`, before the
          // lockstep CLI is installed. Install lockstep (`npm i -g lockstep`) for the full
          // `lockstep check` (adds secret scanning), `lockstep doctor`, and generators.
          check: "pnpm run lint && pnpm run typecheck && pnpm run test",
        },
        devDependencies: {
          turbo: "^2.3.3",
          typescript: "^5.7.2",
        },
      },
      null,
      2,
    ) + "\n",
  );

  add(
    "pnpm-workspace.yaml",
    `packages:\n  - "apps/*"\n  - "packages/*"\n\n# Pre-approve native build scripts (pnpm 11 allowBuilds) so installs are\n# non-interactive. esbuild backs Vite; unrs-resolver backs the TypeScript import\n# resolver used by the module-boundaries lint rule.\nallowBuilds:\n  esbuild: true\n  unrs-resolver: true\n`,
  );

  add(
    "turbo.json",
    JSON.stringify(
      {
        $schema: "https://turbo.build/schema.json",
        tasks: {
          build: { dependsOn: ["^build"], outputs: ["dist/**"] },
          test: { dependsOn: ["^build"] },
          lint: {},
          typecheck: { dependsOn: ["^build"] },
          dev: { cache: false, persistent: true },
        },
      },
      null,
      2,
    ) + "\n",
  );

  add(
    "tsconfig.base.json",
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022",
          lib: ["ES2023", "DOM", "DOM.Iterable"],
          module: "ESNext",
          moduleResolution: "Bundler",
          jsx: "react-jsx",
          strict: true,
          noUncheckedIndexedAccess: true,
          esModuleInterop: true,
          skipLibCheck: true,
          resolveJsonModule: true,
          verbatimModuleSyntax: true,
        },
      },
      null,
      2,
    ) + "\n",
  );

  add(".nvmrc", "20\n");
  add(
    ".editorconfig",
    `root = true\n\n[*]\nindent_style = space\nindent_size = 2\nend_of_line = lf\ncharset = utf-8\ntrim_trailing_whitespace = true\ninsert_final_newline = true\n`,
  );
  add(".gitattributes", "* text=auto eol=lf\n");
  add(".npmrc", "auto-install-peers=true\nengine-strict=true\n");
  add(
    ".gitignore",
    `node_modules/\ndist/\n.turbo/\ncoverage/\n*.tsbuildinfo\n.DS_Store\n\n# secrets — never commit\n.env\n.env.*\n!.env.example\n`,
  );

  add(
    "README.md",
    `# ${name}

Scaffolded by [Lockstep](https://example.com/lockstep). Standards, CI gates, and the AI
assistant's guardrails all derive from \`fe.config.ts\`.

## Quick start
\`\`\`bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm check      # run the local gates (lint, types, tests)
\`\`\`

Install the Lockstep CLI (\`npm i -g lockstep\`) for the full workflow — \`lockstep check\`
(adds secret scanning), \`lockstep doctor\`, \`lockstep g component\`, and \`lockstep upgrade\`.

## What's wired
- **App:** ${config.framework} (bundle budget ${budget}).
- **CI:** ${config.ci.provider} — quality gates + ${config.deploy.auth} deploy.
- **AI:** ${
    config.ai.assistant === "none"
      ? "not configured"
      : `${config.ai.assistant} guardrails in \`${config.ai.assistant === "cursor" ? ".cursor/rules/" : ".claude/"}\``
  }.
- **Security:** secret scanning (${config.security.secretScan}), \`.env\` git-ignored.
`,
  );

  add("fe.config.ts", renderFeConfig(ctx));

  // ---- apps/web ----
  add(
    `${APP_DIR}/package.json`,
    JSON.stringify(
      {
        name: "@app/web",
        version: "0.0.0",
        private: true,
        type: "module",
        scripts: {
          dev: "vite",
          // Type-check with --noEmit (Vite/esbuild does the bundling). Using
          // `tsc -b` here would emit .js next to sources and pollute src/.
          build: "tsc --noEmit && vite build",
          preview: "vite preview",
          test: "vitest run",
          typecheck: "tsc --noEmit",
        },
        dependencies: {
          react: "^19.0.0",
          "react-dom": "^19.0.0",
        },
        devDependencies: {
          "@testing-library/jest-dom": "^6.6.3",
          "@testing-library/react": "^16.1.0",
          "@types/react": "^19.0.0",
          "@types/react-dom": "^19.0.0",
          "@vitejs/plugin-react": "^4.3.4",
          jsdom: "^25.0.1",
          typescript: "^5.7.2",
          vite: "^6.0.5",
          vitest: "^2.1.8",
          zod: "^3.24.1",
        },
      },
      null,
      2,
    ) + "\n",
  );

  add(
    `${APP_DIR}/index.html`,
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${name}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
  );

  add(
    `${APP_DIR}/vite.config.ts`,
    `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
    coverage: {
      provider: "v8",
      thresholds: {
        statements: ${config.standards.coverage.statements},
        branches: ${config.standards.coverage.branches},
      },
    },
  },
});
`,
  );

  add(
    `${APP_DIR}/tsconfig.json`,
    JSON.stringify(
      {
        extends: "../../tsconfig.base.json",
        compilerOptions: { types: ["vitest/globals", "@testing-library/jest-dom"] },
        include: ["src"],
      },
      null,
      2,
    ) + "\n",
  );

  add(
    `${APP_DIR}/src/vite-env.d.ts`,
    `/// <reference types="vite/client" />\n`,
  );

  add(`${APP_DIR}/src/test-setup.ts`, `import "@testing-library/jest-dom/vitest";\n`);

  add(
    `${APP_DIR}/src/main.tsx`,
    `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`,
  );

  add(
    `${APP_DIR}/src/App.tsx`,
    `import { env } from "./env";

export function App() {
  return (
    <main>
      <h1>${name}</h1>
      <p>Scaffolded by Lockstep. API base: {env.VITE_API_BASE_URL}</p>
    </main>
  );
}
`,
  );

  add(
    `${APP_DIR}/src/App.test.tsx`,
    `import { render, screen } from "@testing-library/react";
import { App } from "./App";

describe("App", () => {
  it("renders the app heading", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "${name}" })).toBeInTheDocument();
  });
});
`,
  );

  add(
    `${APP_DIR}/src/App.stories.tsx`,
    `import { App } from "./App";

export default { title: "App", component: App };

export const Default = { render: () => <App /> };
`,
  );

  // Typed env (§5.1) — validated with Zod, names only, never values.
  add(
    `${APP_DIR}/src/env.ts`,
    `import { z } from "zod";

/**
 * Runtime env validation. Reference secrets by NAME only — never inline values.
 * The build fails fast if a required variable is missing or malformed.
 */
const schema = z.object({
  // Format is still validated; the default keeps the app runnable before a
  // real .env is provided (copy .env.example → .env for dev/prod values).
  VITE_API_BASE_URL: z.string().url().default("http://localhost:3000"),
});

export const env = schema.parse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
});
`,
  );

  // Typed API client (§policy no-fetch-in-components).
  add(
    `${APP_DIR}/src/lib/api/index.ts`,
    `import { env } from "../../env";

/**
 * The typed API client. Components must call this instead of \`fetch\` directly
 * (enforced by the \`no-fetch-in-components\` policy). Centralizes base URL,
 * error handling, and — where needed — auth headers.
 */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(new URL(path, env.VITE_API_BASE_URL));
  if (!res.ok) throw new Error(\`API \${res.status}: \${path}\`);
  return (await res.json()) as T;
}
`,
  );

  return files;
}

/** Emit the fe.config.ts that reproduces the current resolved choices. */
function renderFeConfig(ctx: EmitContext): string {
  const c = ctx.config;
  return `import { defineConfig } from "@lockstep/core";

// The single source of truth. Change a rule here and re-run \`lockstep ai claude\`
// + \`lockstep ci github\` so gates and AI guardrails stay in lockstep.
export default defineConfig({
  name: ${JSON.stringify(c.name ?? "lockstep-app")},
  framework: ${JSON.stringify(c.framework)},
  monorepo: { tool: ${JSON.stringify(c.monorepo.tool)} },
  standards: {
    typescript: ${JSON.stringify(c.standards.typescript)},
    coverage: { statements: ${c.standards.coverage.statements}, branches: ${c.standards.coverage.branches} },
    bundleBudget: ${JSON.stringify(c.standards.bundleBudget)},
  },
  ci: { provider: ${JSON.stringify(c.ci.provider)}, previews: ${c.ci.previews}, affectedOnly: ${c.ci.affectedOnly}, oidc: ${c.ci.oidc} },
  deploy: { target: ${JSON.stringify(c.deploy.target)}, auth: ${JSON.stringify(c.deploy.auth)} },
  ai: { assistant: ${JSON.stringify(c.ai.assistant)} },
  security: { secretScan: ${JSON.stringify(c.security.secretScan)}, sbom: ${JSON.stringify(c.security.sbom)}, envExample: ${c.security.envExample} },
});
`;
}
