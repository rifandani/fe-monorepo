# fe-monorepo

[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/rifandani/fe-monorepo)

## 🏁 Getting Started

Open your agent and run: `/getting-started set up this repo`

## Maintenance

- /improve-codebase-architecture

## 🗒️ Notes

- We have adjusted `/tdd` skills from original Matt Pocock's: the agent selects the test seams itself
- The app store marketing, Expo and Emil Kowalski skills are Manual Skills (see the [engineering glossary](docs/GLOSSARY.md)). `/javascript-testing-expert` and `/modern-web-guidance` are also manual, because a comparison showed no better results with them (#261). For the first two groups, start with the Router Skill: `/aso-router` or `/expo-overview`. `bun bump:skills` keeps them manual
- Our custom skills are: `/bump-deps`, `/bump-ui`, `/delete-wt`, `/getting-started`, `/release`, `/settle-pr`, `/upkeep-agent-docs`, `/upkeep-implicit-state-machine`, `/upkeep-lint-suppressions`, `/upkeep-react-patterns`, `/upkeep-storage-space`, `/upkeep-warning-logs`, `/wt`
- Don't forget to sync local env and CI env

## 📱 Apps

- [@workspace/spa](./apps/spa/README.md)
- [@workspace/expo](./apps/expo/README.md)

## 📦 Packages

- [@workspace/core](./packages/core/README.md)
- [@workspace/typescript-config](./packages/typescript-config/README.md)

## 📚 References

### Accessibility

- [Learn Accessibility](https://web.dev/learn/accessibility/welcome)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22)

### Observability

- [Maple](https://maple.dev/docs.md) is the Telemetry Backend.
- Install it one time: `brew install Makisuo/tap/maple`.
- Start it with `bun maple:start`, and stop it with `bun maple:stop`. It listens on `http://127.0.0.1:4318`. Open the dashboard at that URL.
- Query it from a terminal or a coding agent with the `maple` CLI: `maple traces --errors --since 15m`, `maple logs --severity ERROR`, `maple diagnose @workspace/spa`.
- Production setup and agent access: [docs/observability.md](docs/observability.md).

### Performance

- [Capo.js](https://rviscomi.github.io/capo.js/) enhancing the performance of HTML `<head>` by reordering it.
- [Unlighthouse](https://unlighthouse.dev/) measuring the performance of all pages.
- [Web.dev Performance](https://web.dev/learn/performance/welcome)
- [Web Vitals](https://web.dev/explore/learn-core-web-vitals)

### PWA

- [Learn PWA](https://web.dev/learn/pwa/welcome)
- [PWA Checklist](https://web.dev/articles/pwa-checklist)
- [What PWA Can Do Today](https://whatpwacando.today/)

### Security

- [DAST (OWASP ZAP)](./docs/security/dast.md) |
- [web.dev](https://web.dev/learn/privacy/welcome)

### SEO

- [Zhead](https://zhead.dev/) is a `<head>` database. Discover new tags to use to improve your SEO, accessibility and performance.
- [Opengraph Image Playground](https://og-playground.vercel.app/).
- [JSON-LD Playground](https://json-ld.org/playground/).
- [Rich Results Test](https://search.google.com/test/rich-results) for Google or [schema.org Validator](https://validator.schema.org/) for general structured data validation.
