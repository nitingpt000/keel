import type { KeelConfigInput } from "./schema.js";

/**
 * A preset is a partial config plus optional extension points. Presets compose
 * via `extends: [...]` (§9). Kept intentionally light for v0.1 — blueprint,
 * doctor-rule, and AI-emitter extension hooks land as the plugin API grows.
 */
export interface KeelPreset {
  name: string;
  config: Partial<KeelConfigInput>;
}

/**
 * Identity helper that gives users full type-checking + IntelliSense on
 * `fe.config.ts`. Mirrors the `defineConfig` pattern from Vite/Vitest.
 */
export function defineConfig(config: KeelConfigInput): KeelConfigInput {
  return config;
}

export function definePreset(preset: KeelPreset): KeelPreset {
  return preset;
}
