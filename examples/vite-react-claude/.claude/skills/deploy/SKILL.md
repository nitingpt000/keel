---
name: deploy
description: >
  Walk through a deployment. Use when the user says deploy, push to
  staging/prod, or release to an environment.
allowed-tools: Bash, Read
---
## Instructions
Deployment runs through CI (s3-cloudfront, auth: oidc),
never from a local machine. Confirm the target environment, run `lockstep check`,
then trigger the deploy workflow. Environment promotion (dev → staging → prod)
requires the manual approval gate — do not attempt to bypass it.
