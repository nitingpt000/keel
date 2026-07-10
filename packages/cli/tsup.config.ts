import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/program.ts", "src/config-shim.ts"],
  format: ["esm"],
  dts: { entry: ["src/program.ts"] },
  clean: true,
  sourcemap: true,
  target: "node20",
  banner: { js: "#!/usr/bin/env node" },
});
