import { withHeader, type EmitContext, type Emitter } from "@lockstep/core";
import { qualityGatesYml, pullRequestYml, releaseYml, deployYml } from "./workflows.js";

export { qualityGatesYml, pullRequestYml, releaseYml, deployYml };

/** GitHub Actions emitter (§5.4). Reusable-workflow chain with OIDC deploy. */
export const githubCiEmitter: Emitter = {
  name: "ci-github",
  async emit(ctx: EmitContext) {
    if (ctx.config.ci.provider !== "github") return;
    const wf = (name: string, body: string, note: string) =>
      ctx.manifest.write(`.github/workflows/${name}`, withHeader(body, "hash"), note);

    await wf("quality-gates.yml", qualityGatesYml(ctx), "reusable quality gates");
    await wf("pull-request.yml", pullRequestYml(ctx), "PR entrypoint");
    await wf("release.yml", releaseYml(ctx), "release entrypoint");
    if (ctx.config.deploy.target !== "none") {
      await wf("deploy.yml", deployYml(ctx), "OIDC deploy");
    }
  },
};
