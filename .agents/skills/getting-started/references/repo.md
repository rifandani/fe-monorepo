# Repo setup

Use this reference for all projects. Paths are relative to the repo root.

## Identity and package history

- Set the root `package.json` `name`, `description`, `author`, and `license`.
- Set `description`, `author`, and `license` in retained `apps/*/package.json` and `packages/*/package.json`. Keep package names aligned with the chosen scope and workspace references.
- Apply the chosen version policy. If the user requests a reset, account for fixed package groups in `.changeset/config.json`. Clear old entries in `apps/*/CHANGELOG.md` and `packages/*/CHANGELOG.md` only when selected.
- Check the existing `LICENSE` against manifest license fields. Add or update it for the chosen license and preserve required attribution.

If the user changes `@workspace`, find every consumer. Include `.changeset/config.json`, root workspace scripts such as `core`, `spa`, and `expo`, dependency keys with `workspace:*` values, TypeScript `extends`, Vitest aliases, and source imports. Inspect shared alias helpers as well as `vitest.config.ts` files. Update the lockfile through the package manager.

## Repo identity outside manifests

- Change the root README title. Replace the DeepWiki badge and Mintlify destination with the user's sites, or remove those links if replacements do not exist.
- Update the Issue tracker repo in existing `AGENTS.md` or `CLAUDE.md` and any explicit repo target in `docs/agents/issue-tracker.md`. Use the files that exist.
- Change the issues links in `.github/ISSUE_TEMPLATE/bug_report.yml` and `feature_request.yml`.
- Change the report contact in `.github/SECURITY.md` and `.github/CODE_OF_CONDUCT.md`. If the contact is GitHub private vulnerability reporting, enable it on the target repo: `gh api -X PUT repos/<owner>/<repo>/private-vulnerability-reporting`. It is off by default.
- Change `.gitleaks.toml` `title`.
- Remove the template author's home-directory `Read(...)` permissions in `.claude/settings.json`, or replace them with user-supplied paths that are needed. Preserve other permissions.

## Local setup and app removal

Read the runtime and package-manager requirements from `.node-version` and `package.json`. Install dependencies if needed. Use the current prepare script to initialize Husky and other required local setup. Verify that Git uses the intended hooks path. The Telemetry Backend (Maple) is a separate binary that the package manager does not install; install and start it as `docs/observability.md` shows.

For an app selected for removal, inspect its dependents first. Remove its directory and references from root scripts, Changesets groups, Vitest projects and aliases, TypeScript configuration, Portless, security tooling, workflows, and README links where present. Also examine:

- Lint, format, Fallow, Stryker, and editor configuration, `.gitignore`, `.dockerignore`, and `.worktreeinclude`.
- Agent instructions: `AGENTS.md`, `GLOSSARY-MAP.md`, and `docs/agents/`.
- Docs and ADRs about the removed app, for example the SPA DAST scan in `docs/security/` and `docs/adr/`.
- Root dev dependencies that only the removed app uses, and app-specific code in `packages/core`.

Find the remaining references; the second command finds files that name the app but not its path:

```bash
git grep -l -i -E 'apps/<app>|@workspace/<app>|bun <app>' -- . ':!apps' ':!repos' ':!.agents' ':!.claude/skills' ':!.cursor/skills' ':!bun.lock' ':!*CHANGELOG.md'
git grep -l -i -w '<app>' -- . ':!apps' ':!repos' ':!.agents' ':!.claude/skills' ':!.cursor/skills' ':!bun.lock' ':!*CHANGELOG.md'
```

Keep tooling used by the retained app. Regenerate the lockfile with the package manager and check that references to removed workspace packages are resolved.

Review all items, including those in files that have moved. Record absent optional files as not applicable and unresolved choices as pending.
