---
name: bump-deps
description: Update vendored source, JS dependencies, project agent skills, and GitHub Actions; review breaking changes, pass checks, and hand off to commit + /release.
disable-model-invocation: true
---

# Bump deps

Leading word: **bump**. Scope is the root `bump:deps` script (Expo/RN/Tamagui stay where that script leaves them), the vendored source under `repos/`, all project agent skills, and GitHub Actions in `.github/workflows/`. Keep user-global and plugin-managed skills in their own update workflows.

## 1. Sync

Update the vendored source **first**: the script makes commits, so it needs the clean tree that step 2 destroys.

```bash
bun repos:update
```

The script replaces each folder in its `REPOS` list with the upstream tree, without the package manifests and lockfiles. It also replaces local edits. `repos/maple` is not in the list: `AGENTS.md` tells how to update it with its SDK.

**Done when:** the script reports each folder as `updated` or `already at`.

## 2. Apply

Before updates, record the installed JS versions and inventory project skills with `npx --yes skills list`. Compare the list with `skills-lock.json`, `.agents/skills/`, and agent-specific skill directories. For each imported skill, record its source, path, version when present, and lock hash. Save local changes to imported skills for reapplication; keep repo-owned skills local.

For an imported skill missing from the lock, verify its upstream from metadata or git history. Register that skill with `npx --yes skills add <source> --skill <name> --agent <installed-agent> --yes`; repeat `--agent` for its existing agent installations. Report an unresolved source as blocked. Update existing skills only; keep the installed skill set.

Run `bun bump:deps`, then `bun i`, then `bun bump:skills`.

### Impeccable per-agent copies

Only `impeccable` works this way. Upstream `pbakaus/impeccable` publishes a different build of the skill for each agent. This repo keeps those builds as real directories, not links. Each copy has different content on purpose. Do not delete a copy, and do not replace it with a link. All other skills have one copy in `.agents/skills`, and agent directories link to it.

| agent | path (same in upstream and here) |
| --- | --- |
| Codex and other `.agents` readers | `.agents/skills/impeccable` |
| Claude Code | `.claude/skills/impeccable` |
| Cursor | `.cursor/skills/impeccable` |

`bun bump:skills` updates only the `.agents` copy, and it can change the `.claude` copy into a link. After it, sync each row from the upstream commit in `skills-lock.json`. Give `gh api` its own shell call (no pipe, `;` or `&&` — see `AGENTS.md`), write the tarball to a file, and check that the extracted tree exists before replacing any copy:

```bash
# 1. Read the locked commit and create a temp folder
sha=$(jq -r '.skills.impeccable.commit' skills-lock.json)
tmp=$(mktemp -d)

# 2. Download the tarball in its own shell call (substitute $sha and $tmp)
gh api "repos/pbakaus/impeccable/tarball/<sha>" > "<tmp>/impeccable.tar.gz"

# 3. Extract and verify before replacing local copies
tar -xzf "$tmp/impeccable.tar.gz" -C "$tmp" --strip-components=1
test -d "$tmp/.agents/skills/impeccable"
for p in .agents/skills/impeccable .claude/skills/impeccable .cursor/skills/impeccable; do
  test -d "$tmp/$p" && rm -rf "$p" && mkdir -p "$(dirname "$p")" && cp -R "$tmp/$p" "$p"
done
```

When you support a new agent, add its row. A row is stale when upstream no longer ships its path: report it, and keep the local copy.

Then bump the node runtime: set `.node-version` to the newest release on the 26.x line (`curl -s https://nodejs.org/dist/index.json | head -c 200`). Leave `engines.node` alone — it is the support floor, not the pin.

### GitHub Actions

Scan every non-local `uses:` entry across `.github/workflows/*.yml`, grouped by upstream `<owner>/<repo>` (subpath actions such as `github/codeql-action/init`, `analyze`, and `upload-sarif` belong to one repo). Give each `gh api` its own shell call (no loop, pipe, `;`, or `&&` — see `AGENTS.md`).

For each `<owner>/<repo>`:

1. Find the newest stable release tag with `gh api repos/<owner>/<repo>/releases/latest --jq .tag_name`. When `releases/latest` uses a different tag family than the pinned `# vX.Y.Z` comment (for example, `github/codeql-action` publishes `codeql-bundle-*` releases while its action tags are `vX.Y.Z`), query `gh api "repos/<owner>/<repo>/tags?per_page=20" --jq '.[] | "\(.name) \(.commit.sha)"'` and pick the newest stable semver tag in that family (skip prereleases and floating major-only tags).
2. Resolve the peeled 40-character commit SHA with `gh api repos/<owner>/<repo>/commits/<tag> --jq .sha`.
3. Update every occurrence across all `.github/workflows/*.yml` files and subpaths to `uses: <action>@<40-char-sha> # <tag>` so every workflow uses the same pinned SHA and tag for that repo (`zizmor` enforces full SHA pins).

**Done when:** dependency install and skill updates succeeded, each impeccable per-agent copy is a real directory that matches its upstream path at the locked commit, `.node-version` is current, every project skill is accounted for as updated, already current, repo-owned, or blocked with a reason, and every GitHub Action in `.github/workflows/` is pinned to its current peeled 40-character commit SHA with a `# <tag>` comment and aligned across all workflow files. An unchanged version, hash, or SHA is valid when already current.

## 3. Classify

Diff old → new versions, skill hashes, and GitHub Action tags.

- **Vendored** (each `repos/` prefix) — read the source you just updated: its changelog, migration guide, and the API this repo calls. It beats GitHub, and it is already on disk.
- **Skills** — apply the major/minor/patch rules below when the source publishes versions. For every changed skill, also read the installed diff for changes to triggers, steps, scripts, tools, and permissions. If versions or release notes are absent, read its GitHub commit history or compare view for the changed files. A content hash is a revision, not a semantic version; inspect the diff before classifying it.
- **GitHub Actions** — read the GitHub release notes or compare view for every major bump and any release that changes inputs, outputs, permissions, or the runner Node version. For subpath actions (`github/codeql-action/*`), check every subpath used in `.github/workflows/`.
- **Major** — GitHub changelog. If the package ships an upgrade blog (React, Vite/Vitest, Tailwind, TypeScript), read that too. Brief breaking changes that bite *this* repo, then continue.
- **Minor** — same, but only for the **popular** set, or a package that later fails a gate: React, React DOM, TypeScript, Vitest, Tailwind, Ultracite/oxlint.
- **Patch** — skip notes.

**Done when:** every major, popular-minor, changed skill, and major or breaking GitHub Action is accounted for — required notes or history read, relevant breaking changes described, and required code/workflow/config/instruction changes listed with source links.

## 4. Adapt

Apply the required code, workflow, config, and instruction changes from step 3. Reapply local skill changes against the new upstream instructions. Update affected skill references, agent configuration, and tool commands; keep agent links pointed at the intended skill files.

**Replace, don’t decorate.** Adopt experimental APIs only when they retire a pattern this repo already has (workaround, TODO, or a config we already set). New knobs with no current use → mention in the report, leave off.

**Done when:** you did an edit for each bite, or the report tells that the bite does not apply.

## 5. Gates

Check each updated skill's frontmatter, referenced files, required tools, and agent links. For each impeccable per-agent copy, run `diff -rq "$tmp/<path>" <path>`; it must print nothing. Run any validation supplied by its source. Recheck project updates with `npx --yes skills check --project`; resolve failed checks and updates still available. If preserved local changes cause a hash mismatch, compare them with upstream and report the reason.

Verify every non-local `uses:` in `.github/workflows/*.yml` is pinned to a 40-character commit SHA with a `# <tag>` comment, and every occurrence of the same `<owner>/<repo>` shares one SHA and tag across all workflows.

Loop until all green, in parallel/subagent:

1. `bun run check:pr` (all the checks of CI that need no browser)
2. `bun spa build`
3. `bun audit:sca`

**Done when:** all commands pass, skill validation passes, workflow action pins are verified consistent across `.github/workflows/`, each update-check result is explained, and all blocked skills are reported.

## 6. Hand off

Report: vendored folders updated, majors + popular minors, GitHub Actions updated (old → new tag and SHA), skills updated (old → new version/hash), current/local/blocked skills, source links, relevant breaking changes, code/workflow/config/instruction edits, preserved local skill changes, skill validation, experimental adoptions (and skipped knobs).

The vendored updates are already committed; leave dependency, skill, workflow, and lock-file changes uncommitted. Tell the user the next step is: **check the report → commit → `/bump-ui` or `/release`**.

**Done when:** that report is delivered and that next-step line is spoken.
