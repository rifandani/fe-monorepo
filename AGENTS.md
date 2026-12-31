## Language

Always talk in ASD-STE100 Simplified Technical English.

## Product

Read [product.md](product.md) before you plan, scope or triage a feature.

## Vendored repositories

`repos/` holds the source of libraries that this repo uses. Before you use a library API, read its source, tests and agent guide (LLMS.md, AGENTS.md) there, not your memory. Do not edit `repos/` unless the user asks.

- `.ignore` hides `repos/` from a full search. Name the folder to search it: `rg <pattern> repos/effect`.
- `repos/` has no `package.json` or lockfile, because Dependabot reads them. Read those of the installed package in `node_modules`.
- `bun repos:update` updates `repos/effect` and `repos/xstate`.

`repos/maple` holds only the browser SDK source of [Maple](https://github.com/MapleTechLabs/maple): `effect-sdk`, `browser-session` and `sdk-core`, at the tag `@maple-dev/effect-sdk@0.19.1`. The npm package bundles the last two. When you change the SDK version, copy the same paths and `LICENSE` from the new tag, without the `package.json` files.

## Docs

- Domain terms: [GLOSSARY-MAP.md](GLOSSARY-MAP.md). Use its terms in names, tests and issues.
- Decisions: `docs/adr/` and `<workspace>/docs/adr/`. If your change contradicts an ADR, say so.
- Issues: GitHub Issues through `gh` ([docs/agents/issue-tracker.md](docs/agents/issue-tracker.md)).

## GitHub CLI

Give each `gh` command its own Bash call, and add `-R rifandani/fe-monorepo`. Do not put it in a loop, a pipe, or a line with `;` or `&&`: the sandbox then blocks it (`x509: OSStatus -26276`). To read many issues, use one `gh issue list --state all --json number,title,body,labels,comments`, and filter with `--jq`.

## Decisions of the owner

Before you add a step to a script, a config file or a workflow, run `git log -S'<text of the step>' --oneline -- <file>`. If a commit removed that step, do not put it back, also when it corrects the failure. Name the commit, tell the cause, and give the owner the other ways to correct it.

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

Hooks run the affected tests and the docs check when you stop, and `bun run check:pr` when you commit. Use `bun run test --last-failed` only to retry a known failure.
