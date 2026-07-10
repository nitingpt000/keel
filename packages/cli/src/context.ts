import { promises as fs } from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createJiti } from "jiti";
import {
  resolveConfig,
  ChangeManifest,
  GENERATED_BY,
  type EmitContext,
  type ResolvedConfig,
  type KeelConfigInput,
} from "@lockstep/core";

/** Find fe.config.{ts,js,mjs} walking up from `start`. */
export async function findConfigFile(start: string): Promise<string | null> {
  let dir = path.resolve(start);
  for (;;) {
    for (const name of ["fe.config.ts", "fe.config.js", "fe.config.mjs"]) {
      const candidate = path.join(dir, name);
      try {
        await fs.access(candidate);
        return candidate;
      } catch {
        /* keep looking */
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Load and resolve the config from a repo (fe.config.ts), or defaults. */
export async function loadConfig(cwd: string): Promise<{
  config: ResolvedConfig;
  configFile: string | null;
  root: string;
}> {
  const configFile = await findConfigFile(cwd);
  if (!configFile) {
    return { config: resolveConfig([{}]), configFile: null, root: cwd };
  }

  // Fall back to the bundled shim when `@lockstep/core` isn't installed yet (e.g.
  // a freshly scaffolded repo before `pnpm install`). Config files only need
  // the identity `defineConfig` helper at runtime.
  const shimPath = fileURLToPath(new URL("./config-shim.js", import.meta.url));
  const importConfig = async (alias: boolean): Promise<unknown> => {
    const jiti = createJiti(pathToFileURL(configFile).href, {
      interopDefault: true,
      ...(alias ? { alias: { "@lockstep/core": shimPath } } : {}),
    });
    return jiti.import(configFile);
  };

  let loaded: { default?: KeelConfigInput } | KeelConfigInput;
  try {
    loaded = (await importConfig(false)) as typeof loaded;
  } catch (err) {
    if (err instanceof Error && /Cannot find module ['"]?@lockstep\/core/.test(err.message)) {
      loaded = (await importConfig(true)) as typeof loaded;
    } else {
      throw err;
    }
  }
  const input = (("default" in loaded && loaded.default) || loaded) as KeelConfigInput;
  return {
    config: resolveConfig([input]),
    configFile,
    root: path.dirname(configFile),
  };
}

export function makeContext(root: string, config: ResolvedConfig): EmitContext {
  return { root, config, manifest: new ChangeManifest(root, GENERATED_BY) };
}
