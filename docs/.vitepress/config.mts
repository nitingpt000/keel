import { defineConfig } from "vitepress";

const REPO = "https://github.com/nitingpt000/lockstep";

export default defineConfig({
  title: "Lockstep",
  description:
    "One policy definition drives your CI gates and your AI assistant's guardrails — so the assistant can't write code the pipeline then rejects.",
  lang: "en-US",
  // GitHub Pages is served under /lockstep/. Change if deploying to a custom domain.
  base: "/lockstep/",
  cleanUrls: true,
  lastUpdated: true,
  head: [
    ["meta", { name: "theme-color", content: "#3c8772" }],
    ["meta", { property: "og:title", content: "Lockstep — Enterprise Frontend Lifecycle CLI" }],
    [
      "meta",
      {
        property: "og:description",
        content: "One policy set drives CI gates and AI guardrails in lockstep.",
      },
    ],
  ],
  themeConfig: {
    nav: [
      { text: "Guide", link: "/guide/getting-started" },
      { text: "Reference", link: "/reference/config" },
      {
        text: "v0.1",
        items: [
          { text: "Changelog", link: `${REPO}/releases` },
          { text: "Contributing", link: `${REPO}/blob/main/CONTRIBUTING.md` },
        ],
      },
    ],
    sidebar: {
      "/guide/": [
        {
          text: "Introduction",
          items: [
            { text: "What is Lockstep?", link: "/guide/what-is-lockstep" },
            { text: "Getting Started", link: "/guide/getting-started" },
            { text: "Core Concepts", link: "/guide/concepts" },
          ],
        },
        {
          text: "Guides",
          items: [
            { text: "AI adapters (Claude & Cursor)", link: "/guide/ai-adapters" },
            { text: "CI & security gates", link: "/guide/ci-and-security" },
            { text: "Capabilities (lockstep add)", link: "/guide/capabilities" },
            { text: "Safe upgrades", link: "/guide/upgrades" },
          ],
        },
      ],
      "/reference/": [
        {
          text: "Reference",
          items: [
            { text: "Configuration (fe.config.ts)", link: "/reference/config" },
            { text: "CLI commands", link: "/reference/cli" },
          ],
        },
      ],
    },
    socialLinks: [{ icon: "github", link: REPO }],
    search: { provider: "local" },
    editLink: {
      pattern: `${REPO}/edit/main/docs/:path`,
      text: "Edit this page on GitHub",
    },
    footer: {
      message: "Released under the Apache-2.0 License.",
      copyright: "Copyright © 2026 nitingpt000",
    },
  },
});
