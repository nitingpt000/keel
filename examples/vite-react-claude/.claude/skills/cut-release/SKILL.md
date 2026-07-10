---
name: cut-release
description: >
  Cut a release using this repo's release flow. Use when the user says release,
  ship a version, publish, or bump the version.
allowed-tools: Bash, Read
---
## Current state
!`git log $(git describe --tags --abbrev=0 2>/dev/null)..HEAD --oneline`

## Instructions
1. Confirm all commits follow Conventional Commits; flag any that don't.
2. Run `lockstep check`. Do not proceed if gates fail.
3. Summarize the changelog the release will produce and ask for confirmation
   before pushing to the release branch. Never bypass CI.
