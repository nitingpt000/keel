---
"@lockstep/core": patch
---

Derive `LOCKSTEP_VERSION` from `@lockstep/core`'s own `package.json` instead of a
hardcoded constant. A Changesets version bump now automatically updates
`lockstep --version` and the `generated-by: lockstep@x.y.z` headers, so they can't lag
behind the published npm version.
