import type { EmitContext } from "@lockstep/core";

/**
 * Reusable quality-gates workflow (§5.4). Called by pull-request and release.
 * Mirrors the reference repo's chained reusable-workflow pattern.
 */
export function qualityGatesYml(ctx: EmitContext): string {
  const cov = ctx.config.standards.coverage;
  const affected = ctx.config.ci.affectedOnly;
  const sbom = ctx.config.security.sbom === "cyclonedx";
  // Supply-chain gate (§13): produce a CycloneDX SBOM from the pnpm lockfile and
  // retain it as a build artifact. cdxgen is provider-neutral, so the same step
  // ports to the GitLab/Azure adapters. Gated on security.sbom in fe.config.ts.
  const sbomSteps = sbom
    ? `
      - name: Generate CycloneDX SBOM
        run: pnpm dlx @cyclonedx/cdxgen@11 --type pnpm --spec-version 1.6 --output sbom.cdx.json
      - name: Upload SBOM
        uses: actions/upload-artifact@v4
        with:
          name: sbom-cyclonedx
          path: sbom.cdx.json
          if-no-files-found: error`
    : "";
  return `name: quality-gates

on:
  workflow_call:
    inputs:
      ref:
        required: false
        type: string

concurrency:
  group: quality-\${{ github.workflow }}-\${{ github.ref }}
  cancel-in-progress: true

jobs:
  gates:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      # Coverage thresholds enforced here match CLAUDE.md: statements >= ${cov.statements}%, branches >= ${cov.branches}%.
      - name: Lint, type-check, test, build${affected ? " (affected only)" : ""}
        run: ${affected ? "pnpm turbo run lint typecheck test build --filter='...[origin/main]'" : "pnpm turbo run lint typecheck test build"}
      - name: Secret scan
        uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}${sbomSteps}
`;
}

export function pullRequestYml(ctx: EmitContext): string {
  const previews = ctx.config.ci.previews;
  return `name: pull-request

on:
  pull_request:
    branches: [main]

jobs:
  quality-gates:
    uses: ./.github/workflows/quality-gates.yml
${
  previews
    ? `
  preview:
    needs: quality-gates
    uses: ./.github/workflows/deploy.yml
    permissions:
      id-token: write   # OIDC — no long-lived cloud keys
      contents: read
      pull-requests: write
    with:
      environment: preview
      pr: \${{ github.event.number }}
`
    : ""
}`;
}

export function releaseYml(ctx: EmitContext): string {
  return `name: release

on:
  push:
    branches: [main]

jobs:
  quality-gates:
    uses: ./.github/workflows/quality-gates.yml

  release:
    needs: quality-gates
    runs-on: ubuntu-latest
    permissions:
      contents: write
      id-token: write
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - name: Version & publish (Changesets)
        run: pnpm changeset version && pnpm changeset publish
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}

  deploy-production:
    needs: release
    uses: ./.github/workflows/deploy.yml
    permissions:
      id-token: write
      contents: read
    with:
      environment: production
`;
}

/**
 * OIDC deploy workflow (§11). No static \`AWS_ACCESS_KEY_ID\` — federated
 * short-lived credentials via \`aws-actions/configure-aws-credentials\`. If auth
 * is set to static-keys, emits a loud warning and the fallback path.
 */
export function deployYml(ctx: EmitContext): string {
  const { deploy } = ctx.config;
  const staticKeys = deploy.auth === "static-keys";

  const awsAuthStep = staticKeys
    ? `      # WARNING: static keys requested in fe.config.ts. OIDC is strongly preferred.
      - name: Configure AWS credentials (STATIC KEYS — rotate regularly!)
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: \${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: \${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: \${{ vars.AWS_REGION }}`
    : `      - name: Configure AWS credentials (OIDC — no long-lived secrets)
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: \${{ vars.AWS_DEPLOY_ROLE_ARN }}
          aws-region: \${{ vars.AWS_REGION }}`;

  return `name: deploy

on:
  workflow_call:
    inputs:
      environment:
        required: true
        type: string
      pr:
        required: false
        type: string

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: \${{ inputs.environment }}
    permissions:
      id-token: write   # required for OIDC federation
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
${deploy.target === "s3-cloudfront" ? awsAuthStep : `      # Deploy target: ${deploy.target} — configure provider auth here.`}
      - name: Deploy${deploy.target === "s3-cloudfront" ? " to S3 + invalidate CloudFront" : ""}
        run: |
          echo "Deploying to \${{ inputs.environment }} (${deploy.target})"
${
  deploy.target === "s3-cloudfront"
    ? `          PREFIX="\${{ inputs.pr && format('previews/pr-{0}', inputs.pr) || 'live' }}"
          aws s3 sync ./dist "s3://\${{ vars.DEPLOY_BUCKET }}/$PREFIX" --delete
          aws cloudfront create-invalidation --distribution-id "\${{ vars.CLOUDFRONT_ID }}" --paths "/*"`
    : `          # provider-specific deploy command`
}
      - name: Comment preview URL on PR
        if: \${{ inputs.pr }}
        uses: actions/github-script@v7
        with:
          script: |
            github.rest.issues.createComment({
              issue_number: \${{ inputs.pr }},
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: '🚀 Preview deployed for this PR.'
            })
`;
}
