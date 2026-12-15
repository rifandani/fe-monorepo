---
name: release
description: Add a changeset or cut a fixed-version monorepo release (tag + push).
disable-model-invocation: true
---

# Release

Fixed-version Changesets release for this monorepo. Leading word: **release**.

Ask which branch if unclear: **add** (changeset for a PR) or **cut** (version + tag + push).

## Verify config (both branches)

1. Read `.changeset/config.json`.
2. Confirm `fixed` is a non-empty group containing every workspace package below.

**Packages (all four):** `@workspace/core`, `@workspace/expo`, `@workspace/spa`, `@workspace/typescript-config`

**Done when:** those four names are present in `fixed[0]`. If not, stop — repo setup is wrong; do not patch config from this skill.

---

## Branch: add

Write a pending changeset; do not commit.

1. **Survey** — Inspect the change set (diff / commits vs base). Propose one bump: `feat` → minor, `fix`/`chore` → patch, breaking → major.
2. **Confirm** — Present the proposed bump + a short summary. Wait for the user to accept or override.
3. **Write** — Create `.changeset/<slug>.md` (random short slug) with frontmatter listing **all four** packages at the confirmed bump, then the summary body. Prefer writing the file directly over interactive `bun cs`.

**Done when:** the new `.changeset/*.md` exists, names all four packages, bump matches confirmation, and nothing was committed.

---

## Branch: cut

Version packages, commit, tag `vX.Y.Z`, push. No registry publish.

### 1. Preflight

Run all checks; stop on first failure:

| Check | Pass |
| --- | --- |
| Branch | current branch is `main` |
| Sync | `main` matches `origin/main` (fetch first) |
| Clean | `git status` has no staged/unstaged/untracked work (except what you will create) |
| Changesets | ≥1 `*.md` in `.changeset/` besides `config.json` / README |
| Lint/types | `bun lint` exits 0 (it also type-checks) |
| Release gate | `bun run check:release --sha "$(git rev-parse origin/main)"` exits 0: `ci`, `e2e` and `security` passed on that commit, and the latest complete `dast` run passed. If it stops, show each reason (workflow, conclusion, run URL) and stop. |

**Done when:** every row passes.

### 2. Version

Run `bun cs:v`.

**Done when:** every package in the fixed group shares one new version in its `package.json`, each has an updated `CHANGELOG.md`, and pending changeset files are consumed.

### 3. Go

Show the new version `X.Y.Z` and a short release summary. Wait for explicit go before git write/push.

### 4. Commit, tag, push

1. Stage version bumps + CHANGELOGs + deleted changesets.
2. Commit: `chore: release vX.Y.Z`
3. Annotated tag: `git tag -a "vX.Y.Z" -m "vX.Y.Z"`
4. Push: `git push origin main` and `git push origin "vX.Y.Z"`

Push the release commit directly to `main`. The repository ruleset gives the admin a bypass of the required checks for this push ([ADR-0007](../../../docs/adr/0007-route-tests-run-in-vitest-browser-mode.md)).

**Done when:** `origin` has the release commit and tag `vX.Y.Z`. The release workflow (`.github/workflows/release.yml`) runs the release gate again on the release commit, and then creates the GitHub Release from the tag and starts the Mobile Release. If the gate stops, repair the cause and re-run the failed jobs, or make a new patch version. Do not move the tag. Do not run changelogithub locally unless that workflow fails.
