---
name: write-tests
description: >
  Write or extend tests for changed code. Use whenever the user asks to add
  tests, improve coverage, or when a change lands without matching tests.
argument-hint: [path-or-glob]
allowed-tools: Read, Write, Edit, Bash
---
## Current coverage gaps
!`lockstep check --only=coverage --quiet`

## Instructions
Write Testing Library tests for the changed files only. Cover the happy path,
one error path, and any branch logic. Coverage must stay above statements
80% / branches 75%. Run `pnpm test` and confirm green.
