---
"@keel/core": patch
---

Derive `KEEL_VERSION` from `@keel/core`'s own `package.json` instead of a
hardcoded constant. A Changesets version bump now automatically updates
`keel --version` and the `generated-by: keel@x.y.z` headers, so they can't lag
behind the published npm version.
