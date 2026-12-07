# Agent tooling for one app

Read this reference only when the user removes an app. Remove the agent skills and MCP servers that serve only the removed app. Keep shared tooling.

## Classify the skills

Make an inventory with `npx --yes skills list` and `ls .agents/skills`. A skill in `.agents/skills` without an entry in `skills-lock.json` is repo-owned.

Classify each skill as **shared**, **SPA-only**, or **Expo-only** from its description and body. A skill is app-only when all of its guidance targets one platform: browser, DOM, CSS, and web vitals for the SPA; React Native, iOS, Android, and EAS for Expo. A skill with guidance for both platforms is shared.

This is the classification for the template. Verify it, and classify skills that are not in the table:

| Removed app | Imported skills to remove | Repo-owned skills to remove |
| --- | --- | --- |
| SPA | `animation-performance`, `audit-website`, `break-ui`, `core-web-vitals`, `fix-layout-shift`, `modern-web-guidance`, `playwright-cli`, `review-animations` | `bump-ui` |
| Expo | every `eas-*` and `expo-*` skill, `vercel-react-native-skills`, `rozenite`, every skill with the `appeeky/aso-skills` source in `skills-lock.json` | none |

`impeccable`, `vercel-react-best-practices`, `vercel-composition-patterns`, and `security-audit` are shared. Show the removal list to the user and get approval before you remove skills.

## Remove the skills

- **Imported:** `npx --yes skills remove <name>... --yes`. The command removes the skill from `.agents/skills`, its agent links, and its `skills-lock.json` entry.
- **Repo-owned:** delete `.agents/skills/<name>` and its links in `.claude/skills/` and `.cursor/skills/`.

Remove the removed skills from the custom-skill list in the root `README.md`. In each retained repo-owned skill (for example `wt`, `bump-deps`, `upkeep-*`), remove the steps, paths, and commands of the removed app. Find them with:

```bash
git grep -n -i -E 'apps/<app>|bun <app>|<app-name>' -- .agents/skills
```

## Remove the MCP servers

The Expo MCP server serves only Expo. When the user removes Expo, remove the `expo` server from `.mcp.json`, `.codex/config.toml`, and `.cursor/mcp.json`, and from MCP permissions in `.claude/settings.json`. Delete a config file that then has no settings. Search for other agent configuration files that name the server.

**Done:** `npx --yes skills list`, `skills-lock.json`, and `.agents/skills/` show no skill of the removed app. `find -L .claude/skills .cursor/skills -maxdepth 1 -type l` shows no broken links. No retained skill or MCP config names the removed app.
