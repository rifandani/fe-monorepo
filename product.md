# Product

## Vision

fe-monorepo is an opinionated starting point for React web and Expo mobile apps that share one core. It shows that a frontend can have production-grade quality (testing, security, telemetry, accessibility, i18n) from the first commit. It keeps that quality when coding agents write most of the code.

## Users

1. **The maintainer.** Starts each new project from a fork. Problem: each new project starts from zero, and the best patterns stay in old projects.
2. **Open-source developers.** Fork the template, or read it as a reference. Problem: most React and Expo starters show a happy-path demo. They do not show how production-grade auth, errors, testing, security and telemetry fit together.
3. **Coding agents (secondary).** Problem: in a normal repo the agent guesses the conventions, so its output drifts.

Company teams and client teams are not a target.

A user starts from a fork (or GitHub "Use this template"), runs `/getting-started`, then removes the Reference Features that they do not need. A user can keep one app or both. `core` is always present.

## Core features

The product is the template. The app screens are Reference Features that show the patterns. They are not the product.

1. **Two reference apps on one core.** `spa` (web, PWA) and `expo` (iOS and Android). Reference Features: login, home, profile, theme toggle, language toggle, and (SPA only) the Component Catalog. The SPA also has the Feature Flags devtools panel.
2. **Shared `core`.** Session lifecycle (Session Start, Session Refresh with a cross-tab Session Lock, End Session, on a Session Machine), Persistence, an HTTP client with Retry Safety, Expected Failure and Defect, i18n (`en-us`, `id-id`), reusable hooks and utils.
3. **Observability.** OpenTelemetry traces, metrics and logs in both apps. Golden Signals. Telemetry Delivery. Maple as the Telemetry Backend: one local binary in development, self-hosted in production, and a query CLI that agents can use ([ADR-0016](docs/adr/0016-maple-is-the-telemetry-backend.md)).
4. **Quality gates.** The testing ladder (unit, property with fast-check, model with xstate-test, Route Tests in Vitest browser mode, MSW at the network boundary). Mutation testing (advisory). Lint with custom rules. fallow (dead code, duplicates, boundaries, security). SCA, secret scan, and DAST with OWASP ZAP. The `ci`, `e2e` and `security` workflows run on each pull request and on each push to `main`. DAST runs each week. Mutation testing runs on demand.
5. **Agent-ready repo.** `AGENTS.md`, skills (setup, TDD, review, release, upkeep), ADRs, one glossary for each context, and vendored library source under `repos/`.
6. **Release flow.** Changesets and the `/release` skill.

## Business rules

1. `core` stays isomorphic. It runs in the browser and in React Native. It does not import a React Native module, and it uses a browser API only after a check that the API exists.
2. A fork can remove each Reference Feature without breaking the build or the other features.
3. Each app persists exactly one Session or none. Only the Session flows change it.
4. A not-idempotent mutation never retries. Its timeout is an Unknown Outcome.
5. For an Expected Failure, the UI shows a translated message, and the app does not send it to telemetry. For a Defect, the UI shows a generic message, and the app sends the cause to telemetry ([ADR-0012](docs/adr/0012-expected-failures-and-defects.md)).
6. A production build never honors an ON override for a Feature Flag.
7. Every user-visible string comes from a Message Catalog with a flat Translation Key, for each supported Locale.
8. Each new check goes on the Lowest Rung of the testing ladder ([ADR-0013](docs/adr/0013-the-testing-ladder.md)).
9. A decision that is hard to reverse gets an ADR. A new domain term gets a glossary entry.

## Non-goals

1. A backend, a BFF, SSR (for example Next.js), or a database. The template is frontend only. DummyJSON is a placeholder API.
2. A generator CLI (`create-…-app`).
3. Other UI frameworks (Vue, Svelte, Angular, Solid).
4. Publishing `core` or the UI components to npm as a library.
5. Real product domain features (cart, payments, chat). Only Reference Features that show a pattern.
6. Remote config, A/B tests, or a remote feature-flag service.
7. An upgrade path for forks. After a fork, the fork owns its code. We do not give migration guides or merge support.

## Success metrics

### Maintainer

- **Fork to running:** a new project goes from fork to its first deployed screen in 1 working day or less, with `/getting-started`.
- **Freshness:** the maintainer runs `/bump-deps`, `bun bump:skills` and `/bump-ui` at least once each month, and releases at least once each quarter.

### Open source

- GitHub stars, forks, and issues that outside users open go up over time. These metrics are directional only. They do not set priorities.

### Quality

- **Every release:** the latest run of each workflow (`ci`, `e2e`, `security`, `dast`) passes before the release. The release gate (`bun run check:release`) checks this before the tag and again in the release workflow.
- **Security:** 0 known high or critical dependency vulnerabilities, 0 high-risk DAST alerts, 0 leaked secrets.
- **Mutation score:** `core` stays at 80% or more. It is advisory ([ADR-0003](docs/adr/0003-mutation-testing-is-advisory.md)), not a gate.
- **Performance:** SPA Core Web Vitals are "good" at p75: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.
- **Accessibility:** every Reference Feature meets WCAG 2.2 AA.

### Product outcomes

- **Agent autonomy**: 80% or more of `ready-for-agent` issues go to a merged PR with no human commits on that PR and the number of lint suppressions does not increase between releases.
- **Time to a feature**: a fork gets a new feature with a green CI in less than one day.
