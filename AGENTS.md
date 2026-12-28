## Language

Always talk in ASD-STE100 Simplified Technical English.

## Product

Read [product.md](product.md) before you plan, scope or triage a feature.

## Vendored repositories

`repos/` holds the source of libraries that this repo uses. Before you use a library API, read its source, tests and agent guide (LLMS.md, AGENTS.md) there, not your memory. Do not edit `repos/` unless the user asks.

`repos/maple` holds only the browser SDK source of [Maple](https://github.com/MapleTechLabs/maple): `effect-sdk`, `browser-session` and `sdk-core`, at the tag `@maple-dev/effect-sdk@0.19.1`. The npm package bundles the last two. When you change the SDK version, copy the same paths and `LICENSE` from the new tag.

## Docs

- Domain terms: [GLOSSARY-MAP.md](GLOSSARY-MAP.md). Use its terms in names, tests and issues.
- Decisions: `docs/adr/` and `<workspace>/docs/adr/`. If your change contradicts an ADR, say so.
- Issues: GitHub Issues through `gh` ([docs/agents/issue-tracker.md](docs/agents/issue-tracker.md)).

## UI

These rules apply to each screen that you build or change, in both apps and in the devtools panels. `bun lint` checks the rules that syntax can show (`uiRules` in [oxlint.config.ts](oxlint.config.ts)). You must check the rules in the files below yourself. Before you build or change a screen, read each file that applies to the change. For a new screen, read all five. When you finish, compare the screen with each rule in those files, then delete more.

When rules disagree, this is the priority: React Aria defaults, then `apps/spa/DESIGN.md`, then these files.

- [Text](docs/ui/text.md): labels, buttons, descriptions, tooltips and other copy.
- [Content](docs/ui/content.md): which data, badges, color, borders, empty states, upsells and logos to show.
- [Layout](docs/ui/layout.md): page containers, widths, spacing, alignment and control sizes.
- [Behavior](docs/ui/behavior.md): clickable rows, long lists and loading states.
- [Consistency](docs/ui/consistency.md): a pattern that sibling pages share, or UI that you remove.

## Checks

Before you write a check, find the failure kind in [ADR-0013: The testing ladder](docs/adr/0013-the-testing-ladder.md). Put the check on its Lowest Rung.

Lint, tests and typerange use most of the CPU and 2 GB of memory. Run each full check one time for a change, not after each edit:

- While you work, test the changed files only: `bunx vitest related --run <files>`. A hook lints each file that you edit.
- Before you open or update a PR, run `bun lint` and `bun run test` one time.
- Write the output of a full check to a file and search that file. Do not run the check again to see a different part of its output.
- Do not run two full checks at the same time.
