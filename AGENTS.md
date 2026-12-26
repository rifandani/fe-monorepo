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

These rules apply to each screen that you build or change, in both apps and in the devtools panels. `bun lint` checks the rules that syntax can show (`uiRules` in [oxlint.config.ts](oxlint.config.ts)). You must check the rules below yourself. When you change a screen, compare it with each rule, then delete more.

When rules disagree, this is the priority: React Aria defaults, then `apps/spa/DESIGN.md`, then this list.

Text:

- Keep only the text that a person needs to act. Show each fact one time on a page.
- Use words that customers know. Use one term for one concept on each surface.
- Name the exact action on a button: "Create project".
- Write literal copy. Show real data or the real product UI, never invented metrics.
- Give an input one visible label. Add a `Description` only when a person needs it to fill in the field, for example a password format.
- Put text that a person can miss in a `Tooltip`. React Aria does not open a tooltip on touch, so put text that a person needs on the page or in a `Popover`.

Content:

- Show data only when a person can act on it. Delete counts, timestamps and KPI tiles that fail this test.
- Use a badge only for an exception that a person must notice.
- Use color only for meaning. Build hierarchy with type size and weight first.
- Use the fewest borders that you can, and only one level of them.
- Hide a section that does not apply. Show an empty state only when a person can add the data. Tell in it what they get, and add the action.
- Upsell UI can use color, repeat its action and show locked features.
- Show the logo of a brand, dependency or integration in place of its name.

Layout:

- Give each view one dominant element, and keep the main content above the fold on a 14-inch laptop. Check narrow widths.
- Put related items near each other, and larger gaps between groups. Put a control next to the thing that it changes.
- Use the shared page container, and its full width before you wrap or truncate. Only a short form or a standalone card can limit its width.
- Put padding on the parent. Use one alignment in a section, and one size for sibling controls.
- Reserve space for loading, hover and selected states.

Behavior:

- Make the full row clickable, with a cue that shows before hover.
- Show a summary first, and put a long list behind "Show more".
- Use one skeleton that has the shape of the final layout, until the data is there.

Consistency:

- Use the existing component, and make the same change on all sibling pages.
- When you remove UI, remove its messages, props and helpers too.

## Checks

Before you write a check, find the failure kind in [ADR-0013: The testing ladder](docs/adr/0013-the-testing-ladder.md). Put the check on its Lowest Rung.
