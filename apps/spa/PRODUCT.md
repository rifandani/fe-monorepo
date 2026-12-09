# Product

<!-- impeccable:product-schema 1 -->

The root [`product.md`](../../product.md) is the source for the product facts (vision, users, core features, business rules, non-goals, success metrics). This file adds only the design context for `@workspace/spa`. When the two files disagree, the root `product.md` is correct; update this file to match it.

## Platform

web

## Users

In priority order, from the root `product.md`:

1. **The maintainer.** Starts each new project from a fork, and wants the best patterns to transfer instead of starting from zero.
2. **Open-source developers.** Fork the template or read it as a reference. They want to see how production-grade auth, errors, testing, security and telemetry fit together, not a happy-path demo.
3. **Coding agents (secondary).** Read the repo conventions so that their output does not drift.

Company teams and client teams are not a target.

## Product Purpose

`@workspace/spa` is the web Reference App of the template: a React 19 PWA on the shared `core`. Its screens are Reference Features that show the patterns. They are not the product. Success means a fork can keep the foundations (routing, forms, accessible components, i18n, theme, telemetry, tests) and remove each Reference Feature without breaking the build.

## Positioning

Not a blank Vite starter and not an end-user product. The SPA shows production-grade quality from the first commit: accessible React Aria / Intent UI components, PWA, i18n, theme, OpenTelemetry, Feature Flags and the testing ladder, on a `core` that it shares with the Expo app. Other starters can copy the stack list. They cannot truthfully claim the same teaching surfaces (the Component Catalog, the Feature Flags devtools panel, Route Tests) as their reason to exist.

## Operating Context

- Monorepo app under `apps/spa`. Session, HTTP client, i18n and hooks come from `@workspace/core`.
- Local dev with `bun spa dev` (Vite through portless). Unit tests and Route Tests run in Vitest (browser mode).
- Reference Features: login, home, profile menu, theme toggle, language toggle, and the Component Catalog at `/master-design` (Feature Flag `componentCatalog`). The Feature Flags devtools panel is SPA only.
- People evaluate the SPA by reading and running it: the Component Catalog, the auth flow, and the docs in `apps/spa/docs`. They do not complete an end-user business workflow.

## Capabilities and Constraints

- Client-only SPA: Vite, React 19, TanStack Router, Query and Form. No backend, BFF or SSR. DummyJSON is a placeholder API.
- UI is built on React Aria Components / Intent UI. The Component Catalog shows the variants.
- Every user-visible string comes from a Message Catalog with a flat Translation Key, for each Locale (`en-us`, `id-id`).
- An Expected Failure shows a translated message. A Defect shows a generic message ([ADR-0012](../../docs/adr/0012-expected-failures-and-defects.md)).
- A production build never honors an ON override for a Feature Flag.
- Performance target: Core Web Vitals "good" at p75 (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1).
- Real product domain features (cart, payments, chat) are a non-goal. Screens stay Reference Features.

## Brand Commitments

- Identity: `@workspace/spa`, "Bulletproof React.js 19 Template". MIT license.
- Author and publisher: Tri Rizeki Rifandani (Rizeki Rifandani in SEO metadata).
- There is no separate marketing brand, logo lockup or voice guide. A fork replaces this identity in `/getting-started`.

## Evidence on Hand

- Runnable app: login, home, profile menu, Component Catalog, theme and language toggles, Feature Flags devtools panel.
- Docs: `apps/spa/docs`, the ADRs in `docs/adr/`, app `AGENTS.md` and `README.md`.
- Unit tests, Route Tests, e2e tests and the CI, security and DAST workflows.
- Assets: favicon, PWA icons and `og.png` in `apps/spa/public`.
- There are no customer testimonials, case studies, benchmarks or press. Future work must not invent them.

## Product Principles

1. **Reference, not product.** Screens stay thin and show a pattern. The foundations are the value.
2. **Accessible by default.** React Aria patterns and WCAG 2.2 AA do not regress.
3. **Removable features.** Each Reference Feature can go away without breaking the others.
4. **Catalog as proof.** The Component Catalog is a teaching surface, not optional chrome.
5. **Honest claims.** No invented customers, metrics or certifications.

## Accessibility & Inclusion

Required standard: every Reference Feature meets WCAG 2.2 AA. This is a target that the project verifies, not a certification. The UI must stay usable with a keyboard and a screen reader through React Aria Components. Locales: English (`en-us`) and Indonesian (`id-id`).
