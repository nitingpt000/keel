/**
 * Zero-dependency shim for loading `fe.config.ts` in repos where `@lockstep/core`
 * isn't installed yet (e.g. right after `lockstep create`, before `pnpm install`).
 * The loader aliases `@lockstep/core` to this file as a fallback. Config files only
 * need the identity helpers at runtime — types are erased.
 */
export const defineConfig = <T>(config: T): T => config;
export const definePreset = <T>(preset: T): T => preset;
