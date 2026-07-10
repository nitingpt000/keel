import { type EmitContext, type Emitter } from "@lockstep/core";
import { renderScaffold } from "./scaffold.js";
import {
  renderContributing,
  renderSecurityMd,
  renderEnvExample,
  renderCodeowners,
} from "./governance.js";

export { renderScaffold, renderContributing, renderSecurityMd, renderEnvExample, renderCodeowners };

/**
 * Governance docs (§5.7) — regenerated from the policy set, so they're safe to
 * re-emit on `lockstep upgrade` when policies change. Kept separate from the base
 * scaffold, which also writes one-time app source that upgrade must not touch.
 */
export const governanceEmitter: Emitter = {
  name: "governance",
  async emit(ctx: EmitContext) {
    await ctx.manifest.write("CONTRIBUTING.md", renderContributing(ctx), "governance");
    await ctx.manifest.write("SECURITY.md", renderSecurityMd(ctx), "governance");
    await ctx.manifest.write(".github/CODEOWNERS", renderCodeowners(ctx), "governance");
    if (ctx.config.security.envExample) {
      await ctx.manifest.write(".env.example", renderEnvExample(ctx), "typed env");
    }
  },
};

/** Base scaffold + governance emitter (§5.1, §5.7). Used by `lockstep create`. */
export const scaffoldEmitter: Emitter = {
  name: "blueprints",
  async emit(ctx: EmitContext) {
    for (const f of renderScaffold(ctx)) {
      await ctx.manifest.write(f.path, f.contents, f.note ?? "scaffold");
    }
    await governanceEmitter.emit(ctx);
  },
};
