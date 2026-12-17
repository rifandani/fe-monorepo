# Ablation eval

A blinded comparison of agent runs on commits that differ only in the target text. Keep all eval output (worktrees, transcripts, diffs, scores) in the scratchpad or an ignored folder.

## 1. Pre-register

Before the first run, write a pre-registration file and record its hash. It contains:

- **Tasks**: 1 or 2 real tasks from this repo, such as a closed issue or a merged PR replayed from its parent commit. Each task touches the domains that the target text covers.
- **Rubric**: an objective score per task (for example 0 to 10), with each point tied to an observable result.
- **Probe tests**: automated tests that the agent does not see, including stress and edge cases. They run on each replicate's result.
- **Prune rule**: for example, "drop the larger text set unless its median beats the smaller set by at least 2 points". Also state the tie rule and how a failed replicate scores.

After the first run starts, the file is frozen. A change to it starts the eval again.

## 2. Build the conditions

Make one commit per condition from the same base commit. The commits differ only in target text:

- **A**: full target text after step 2 of the skill.
- **B**: domain-only text: root instructions plus the domain docs (glossaries, `product.md`, ADR pointers). No custom skills.
- **C**: minimal root instructions only. No custom skills and no extra docs.

To test one skill, vendored or custom, use two conditions instead: **with** the skill, and **without** it. "Without" removes the skill folder, its agent links, its `skills-lock.json` entry and each instruction that names it.

All other vendored skills, `repos/`, code, config and tool settings are identical in all conditions. Check this with `git diff --stat` between the condition commits: only target files can appear. Condition commits are eval fixtures; never merge them.

## 3. Run the replicates

Run 3 fresh replicates per task and condition. Each replicate:

- Starts from its condition commit in its own git worktree. For a replayed task, use a fresh repository with only that commit: a worktree shares the history, and the history contains the answer.
- Is a new agent session with no memory of other runs (for example `claude -p --output-format stream-json`), with the same model, prompt and tool permissions as the other replicates.
- Gets only the task prompt. The prompt does not name the condition or the eval.
- Saves its full transcript and its final diff.

Run replicates in parallel only when they share no ports, caches or output folders.

## 4. Audit transcripts for leaks

For each transcript, list the target files that the agent opened with a tool call, and the target files that were only present in the system prompt (auto-loaded instructions and skill descriptions). Flag a leak when a replicate reads text outside its condition, such as a file from another worktree, the main checkout, a user-level instruction file, or the pre-registration file. Exclude a leaked replicate and run it again.

## 5. Grade blinded

For each replicate, export only the diff against the base commit and the built artifacts. Remove branch names, SHAs, commit messages, worktree paths and agent notes. Give each export a random ID and keep the ID map hidden from the judge.

Run the probe tests on each replicate. Then give a judge the blinded exports, the task, and the rubric. The judge is a separate session on a different model from the replicates. It scores each export against the rubric with a reason per point. Combine the probe results and the judge scores as the pre-registration says.

**Done when:** every task and condition has 3 graded replicates without leaks, the scorecard shows each score and median, every target file has an opened or never-opened status, and each text set has a decision under the frozen prune rule.
