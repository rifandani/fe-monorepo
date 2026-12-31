# Agent eval

This eval gives real Claude Code runs the tasks that agents failed in this repo. Then it runs the CI checks on the result.

```bash
bun run eval --ref HEAD --name before   # the last commit
bun run eval --name after               # your changes that are not committed
bun run eval read-issues --repeat 3     # one case, three runs
bun run eval --holdout                  # cases that you do not use for tuning
```

Run it from a terminal, not from the sandbox of an agent. Each run uses the quota of your Claude subscription. `--max-usage 0.8` starts no new run when 80% of the five-hour quota is used.

## What to change

| To change | Edit |
| --- | --- |
| Instructions | `AGENTS.md`, `docs/` |
| Skills | `.agents/skills/` |
| Hooks and commands | `scripts/`, `package.json`, `.claude/settings.json` |
| System prompt | [environment/append-system-prompt.md](environment/append-system-prompt.md) |
| Sandbox and fake `gh` | [environment/](environment/) |
| A task and its checks | `cases/<id>.ts` |

The run copies the repo with your changes, but without `evals/`, so the agent cannot see the cases.

## Results

Each run saves its transcript, patch, answer and grades in `results/<run>/<case>/`. Read the transcript of a failed check before you change a rule: the check can be wrong.
