import path from "node:path";
import pc from "picocolors";
import { ChangeManifest, GENERATED_BY } from "@lockstep/core";
import { loadConfig } from "../context.js";
import { applyManifest } from "../apply.js";

/**
 * `lockstep generate|g <kind> <Name> [feature]` — emits source + test + story that
 * already satisfy the gates. The `new-component` skill drives this so the AI's
 * output matches human output (§3.1, §7.3).
 */
export async function generateCommand(
  kind: string,
  name: string | undefined,
  feature: string | undefined,
  opts: { dryRun?: boolean },
): Promise<void> {
  if (kind !== "component") {
    console.log(pc.yellow(`Generator "${kind}" is not implemented yet. Available: component.`));
    process.exitCode = 1;
    return;
  }
  if (!name || !/^[A-Z][A-Za-z0-9]+$/.test(name)) {
    console.log(pc.red("Component name must be PascalCase, e.g. `lockstep g component UserCard`."));
    process.exitCode = 1;
    return;
  }

  const { root } = await loadConfig(process.cwd());
  const feat = feature ?? "shared";
  const dir = path.posix.join("apps/web/src/features", feat, "components", name);
  const manifest = new ChangeManifest(root, GENERATED_BY);

  await manifest.write(
    `${dir}/${name}.tsx`,
    `export interface ${name}Props {
  /** TODO: describe props. */
  label?: string;
}

export function ${name}({ label = "${name}" }: ${name}Props) {
  return <div className="${camel(name)}">{label}</div>;
}
`,
    "component source",
  );

  await manifest.write(
    `${dir}/${name}.test.tsx`,
    `import { render, screen } from "@testing-library/react";
import { ${name} } from "./${name}";

describe("${name}", () => {
  it("renders its label", () => {
    render(<${name} label="hello" />);
    expect(screen.getByText("hello")).toBeInTheDocument();
  });
});
`,
    "colocated test",
  );

  await manifest.write(
    `${dir}/${name}.stories.tsx`,
    `import { ${name} } from "./${name}";

export default { title: "${feat}/${name}", component: ${name} };

export const Default = { args: { label: "${name}" } };
`,
    "story",
  );

  await manifest.write(
    `apps/web/src/features/${feat}/index.ts`,
    `export * from "./components/${name}/${name}";\n`,
    "barrel export (append manually if the barrel already has entries)",
  );

  console.log(pc.bold(`\nGenerating ${pc.cyan(name)} in feature ${pc.cyan(feat)}\n`));
  await applyManifest(manifest, {
    dryRun: opts.dryRun === true,
    command: `g component ${name}`,
    now: new Date().toISOString(),
  });
}

function camel(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
