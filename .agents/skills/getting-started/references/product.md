# Product setup

Use this reference for all projects. Paths are relative to the repo root.

The root `product.md` describes the **template**, not the user's product. Rewrite it for the user's project. Keep the headings and their order. They come from the Kiro `product.md` format:

```
# Product
## Vision
## Users
## Core features
## Business rules
## Non-goals
## Success metrics
```

Interview the user one section at a time, in this order. For each section, read the template text first, then suggest an answer from the defaults below. When the user does not know an answer yet, write the suggested answer and record the section as pending.

## Sections

| Section | What it holds | Suggested answer |
| --- | --- | --- |
| Vision | 1–3 sentences: why the project exists | A draft from the description that the user gave in step 2 |
| Users | Each user and their main problem. If there is more than one user, a priority order that decides conflicts. | The user's own users. Remove the maintainer and the open-source developers. Keep the coding agent user if the user keeps `AGENTS.md` and the quality gates. |
| Core features | What the project does **today**, not the plans | The features in `src/features/` of each kept app, and the kept parts of `packages/core`. Remove the sentence "The product is the template". |
| Business rules | The domain logic that the code must respect, one line for each rule | Two parts: the rules of the user's domain, and the template rules that still apply. Each template rule links to its glossary or ADR. |
| Non-goals | What the project will not build, by decision | The template list. The user keeps or removes each line, then adds the non-goals of the domain. |
| Success metrics | Each metric with a target that can be measured | The "Quality" metrics, if the user keeps the CI. The "Product outcomes" metrics: keep "Agent autonomy" if the user keeps `AGENTS.md` and the issue triage labels, and keep "Time to a feature". Then ask for the outcomes of the user's product. |

## Template text that does not apply to a fork

These lines describe the template only. Remove them unless the user asks to keep one:

- **Users:** the maintainer, the open-source developers, the line "Company teams and client teams are not a target", and the paragraph about forks and `/getting-started`.
- **Business rules:** "A fork can remove each Reference Feature".
- **Non-goals:** the generator CLI, publishing to npm, "Real product domain features", and the upgrade path for forks.
- **Success metrics:** the "Maintainer" and "Open source" sections.

When the user keeps no Reference Feature, also remove the **Reference Feature** entry from `packages/core/GLOSSARY.md`.

## Rules that depend on the apps

- If the user removes the SPA, remove each line about it: the Component Catalog, the Feature Flags panel and the Feature Flag rule, the Core Web Vitals metric, and DAST.
- If the user removes Expo, remove each line about iOS, Android and React Native. Ask whether `core` must stay isomorphic. Keep the rule only if the user plans a second platform.

## Links

`product.md` links to a glossary or an ADR and does not copy its text. When the user removes an ADR or a glossary in step 7, remove its link from `product.md`.

The SPA has a second file, `apps/spa/PRODUCT.md`, for the Impeccable design workflow. The root `product.md` is the source for the product facts. `apps/spa/PRODUCT.md` adds only the design context.
