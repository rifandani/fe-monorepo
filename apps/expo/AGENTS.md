# `expo` app

## Do not trust your training data

Expo changes its APIs in each SDK release. Before you write code that uses an Expo, EAS or React Native API, read the `expo` major version in `package.json` and read the docs for that version: `https://docs.expo.dev/versions/v<major>.0.0/`. For other topics, start at https://docs.expo.dev/llms.txt.

## Rules

- Add packages with `bunx expo install <package>`, not `bun add`. It picks the versions that agree with the SDK. `bunx expo install --fix` repairs them.
- `ios/` and `android/` are generated (Continuous Native Generation). Change native behavior in `app.config.ts` and config plugins.
- After you add a library with native code, the app needs a new development build (`bunx expo run:ios|android` or `eas build --profile development`). Run the EAS CLI as `bunx eas-cli <command>`.
- Before you add a dependency, look for an Expo module or a skill that does the job.

## Skills

Start with the Router Skill, `expo-overview`. The other `expo-*` and `eas-*` skills are Manual Skills: read `.agents/skills/<name>/SKILL.md`. The Router Skill does not list `expo-mascot` (a 2D mascot) and `expo-migrate-module` (Expo Modules API 1.0 to 2.0). If a skill and this file do not agree, obey this file.

## Tools for the running app

`bun expo dev` starts Metro with the Expo MCP server (`EXPO_UNSTABLE_MCP_SERVER=1`) and Rozenite (`WITH_ROZENITE=true`).

- Expo MCP (simulator screenshots, tap, find view by `testID`, logs): the Expo CLI must be logged in with the same account as the MCP server (`bunx expo whoami || bunx expo login`). After you start or stop the dev server, reconnect the MCP server. One dev server connection at a time; iOS tools need a macOS simulator.
- Rozenite for Agents (from `apps/expo`, with the app connected): `bunx rozenite agent domains`, then `bunx rozenite agent workspace/feature-flags list-flags` or `set-override --id <id> --enabled true`. After you change `packages/rozenite-feature-flags-plugin`, run `bun expo rozenite:build`.
