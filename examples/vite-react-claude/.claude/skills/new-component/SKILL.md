---
name: new-component
description: >
  Create a new React component that matches this repo's conventions (colocated
  test, Storybook story, barrel export, module boundaries). Use this whenever
  the user asks to add, create, or scaffold a component, element, widget, or UI
  piece — even if they don't say the word "component".
argument-hint: <ComponentName> [feature]
allowed-tools: Read, Write, Edit, Bash
---
## Instructions
Generate the component via the repo's generator so output stays consistent:

!`lockstep g component $ARGUMENTS --dry-run`

Review the planned files, then run the same command without `--dry-run`. Ensure the component:
- lives under the correct feature (respect module boundaries),
- has a colocated `*.test.tsx` (Testing Library) and `*.stories.tsx`,
- is exported from the feature's barrel,
- passes `lockstep check` before you report done.
