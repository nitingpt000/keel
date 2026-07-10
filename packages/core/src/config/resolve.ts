import { KeelConfigInputSchema, type KeelConfigInput, type ResolvedConfig } from "./schema.js";

/** Deep-merge plain objects; arrays and primitives are replaced (last wins). */
function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, override: Partial<T>): T {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return (override ?? base) as T;
  }
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    const existing = out[key];
    if (isPlainObject(existing) && isPlainObject(value)) {
      out[key] = deepMerge(existing, value);
    } else {
      out[key] = value;
    }
  }
  return out as T;
}

export class ConfigError extends Error {
  constructor(
    message: string,
    readonly issues?: unknown,
  ) {
    super(message);
    this.name = "ConfigError";
  }
}

/**
 * Resolve a config from layered inputs: presets → user config → CLI overrides
 * (last wins), then validate against the schema which fills every default.
 *
 * Policy arrays are the exception to "last wins": they concatenate so an org
 * preset's rules and a repo's local rules both survive (deduped by id).
 */
export function resolveConfig(
  layers: Array<Partial<KeelConfigInput>>,
): ResolvedConfig {
  let merged: Partial<KeelConfigInput> = {};
  const policyAcc: NonNullable<KeelConfigInput["standards"]>["policies"] = [];

  for (const layer of layers) {
    if (!layer) continue;
    const layerPolicies = layer.standards?.policies;
    if (Array.isArray(layerPolicies)) policyAcc.push(...layerPolicies);
    merged = deepMerge(merged, layer);
  }

  // Reapply the accumulated, deduped policy set (last definition of an id wins).
  if (policyAcc.length > 0) {
    const byId = new Map<string, (typeof policyAcc)[number]>();
    for (const p of policyAcc) byId.set(p.id, p);
    merged = deepMerge(merged, {
      standards: { ...(merged.standards ?? {}), policies: [...byId.values()] },
    });
  }

  const parsed = KeelConfigInputSchema.safeParse(merged);
  if (!parsed.success) {
    throw new ConfigError(
      "Invalid Lockstep configuration:\n" +
        parsed.error.issues
          .map((i) => `  • ${i.path.join(".") || "(root)"}: ${i.message}`)
          .join("\n"),
      parsed.error.issues,
    );
  }
  return parsed.data;
}
