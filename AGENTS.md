## Language

Always talk in ASD-STE100 Simplified Technical English.

## Product

Read [product.md](product.md) before you plan, scope or triage a feature.

## Vendored repositories

`repos/` holds the source of libraries that this repo uses. Before you use a library API, read its source, tests and agent guide (LLMS.md, AGENTS.md) there, not your memory. Do not edit `repos/` unless the user asks.

## Docs

- Domain terms: [GLOSSARY-MAP.md](GLOSSARY-MAP.md). Use its terms in names, tests and issues.
- Decisions: `docs/adr/` and `<workspace>/docs/adr/`. If your change contradicts an ADR, say so.
- Issues: GitHub Issues through `gh` ([docs/agents/issue-tracker.md](docs/agents/issue-tracker.md)).

## Checks

When writing tests, call Skill tool with `/javascript-testing-expert`.

Before you write a check, find the failure kind in [ADR-0013: The testing ladder](docs/adr/0013-the-testing-ladder.md). Put the check on its Lowest Rung.
