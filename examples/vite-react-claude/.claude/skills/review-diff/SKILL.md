---
name: review-diff
description: >
  Review the current diff before a commit or PR. Use when the user says review,
  check my changes, or is about to commit/push.
allowed-tools: Read, Grep, Glob, Bash
---
## The diff
!`git diff HEAD`

## Instructions
Review by severity (critical → nit). Check correctness, the repo's policy rules,
missing tests, and accessibility on changed components. Then run `lockstep check`
and report anything it flags. Do not modify files — report findings only.
