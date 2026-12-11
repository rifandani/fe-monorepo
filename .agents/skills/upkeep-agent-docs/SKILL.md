---
name: upkeep-agent-docs
description: Audit agent-facing text (AGENTS.md, CLAUDE.md, custom skills, rules, agent docs), turn enforceable rules into checks, and keep only the text that a blinded ablation eval proves useful.
disable-model-invocation: true
---

# Upkeep agent docs

Replace agent-facing prose with executable checks, then prove with an ablation eval which remaining text earns its context load. A check is a lint, a type, a typed API, a test, or a rule in `check:docs`. Prose stays only for an irreducible judgment call that no check can catch.

## Scope

The audit covers the **target set**:

- Root and workspace `AGENTS.md` and `CLAUDE.md` files.
- Agent rule files in `.cursor/`, `.codex/` and `.claude/` (not `settings*.json`).
- Agent docs that a pointer in the files above reaches, such as `docs/agents/`, `GLOSSARY-MAP.md`, glossaries and `product.md`.
- **Custom skills**: each folder in `.agents/skills/` that has no entry in `skills-lock.json`. Compute this list from the environment every run; the custom-skill list in `README.md` is a cross-check, and a difference between the two is a finding.

**Vendored skills** (the entries in `skills-lock.json`, installed with `npx skills`) and `repos/` are outside the target set. Their upstream owns them: read them only to find duplicates of target text, and keep them byte-identical in every eval condition. ADRs record decisions: audit only the agent instructions in them, and keep the decision record.

## 1. Inventory

List every file in the target set with its path, byte size, and the pointer that loads it: always loaded (root instructions, a skill description), loaded through a pointer, or unreached. Record the always-loaded byte total separately.

Split each file into claims. Classify each claim:

- **Restates**: the code, types, config, scripts, `--help` output or directory layout already say it. Action: delete.
- **Enforceable**: a check can catch a violation. Action: convert, then delete the prose.
- **Judgment**: no check can catch it. Action: candidate to keep, only if concise and not a no-op.

Also mark duplicates (the same meaning in two target files, or a target file that repeats a vendored skill) and stale claims (the behavior they describe changed). Read the [`writing-for-agents`](../writing-for-agents/SKILL.md) skill for the meaning of no-op, duplication and sediment.

**Done when:** every file in the target set is in the inventory with its size and load path, and every claim has one class with evidence (the file, config or command that restates it, the check that can enforce it, or the reason no check can).

## 2. Enforce, then prune

For each enforceable claim, in this order:

1. Find the failure kind in [ADR-0013: The testing ladder](../../../docs/adr/0013-the-testing-ladder.md) and put the check on its Lowest Rung. Doc and skill structure rules go in `scripts/docs/check-docs-core.ts` with a unit test; code rules go in `oxlint.config.ts`, Fallow config, types, or tests.
2. Make the check go **red** on a real or seeded violation, then green on the fixed repo. A check that cannot go red is not a conversion.
3. Wire the check into CI if its command is not already there.
4. Delete the prose. Delete restated and stale claims and merge duplicates into a single source of truth.

Shrink the root instructions to judgment claims only. Keep each pointer that fires a disclosed doc, and sharpen its wording before you inline its target.

**Done when:** every enforceable claim has a check that went red and then green, every restated or stale claim is gone, and the repo checks pass. A claim that you could not convert stays in the inventory with the blocker.

## 3. Ablation eval

Run the eval in [EVAL.md](EVAL.md) on the text that survived step 2. The eval spends real agent runs: state the run count and the model before you start.

**Done when:** EVAL.md's completion criterion is met.

## 4. Apply the prune rule

Delete each text set that fails the pre-registered prune rule. Do not change the rule after you see the results. Update every pointer to deleted text, the custom-skill list in `README.md`, and `.claude/skills` links for deleted custom skills.

Turn each recurring failure mode from the transcripts into a check, with the same red-then-green proof as step 2, not into new prose.

**Done when:** every text set has a keep or delete decision from the rule, every recurring failure mode has a check or a recorded blocker, and `bun run check:docs`, lint, typecheck and the affected tests pass.

## 5. Report

Report:

- The inventory totals: bytes before and after, always-loaded bytes before and after, claims per class.
- Each check added, with the claim it replaced.
- The scorecard per task and condition: each replicate score, the median, and the probe test results.
- The target files that no transcript opened, and the files that were only present in the system prompt.
- Where extra text helped, hurt, or made no difference, with transcript evidence.
- The decision for each text set under the prune rule.

Leave changes uncommitted unless the user requests a commit.
