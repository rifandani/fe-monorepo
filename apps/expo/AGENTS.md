# `expo` app

Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

```bash
bunx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
bunx expo start              # start the dev server
bunx expo lint               # lint
bunx tsc --noEmit            # typecheck
bunx expo-doctor             # diagnose dependency and config issues
bunx expo install --fix      # fix incompatible package versions
```

## Expo MCP

The `expo` MCP server (`https://mcp.expo.dev/mcp`, OAuth with an Expo account) is set in `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, `.codex/config.toml` and `.zed/settings.json`.

Local capabilities (simulator screenshots, tap, find view by `testID`, app logs, React Native DevTools, Expo Router sitemap) need all of these:

1. `expo-mcp` is a dev dependency of this app (done).
2. The Expo CLI is logged in with the same account as the MCP server: `bunx expo whoami || bunx expo login`.
3. The dev server runs with `EXPO_UNSTABLE_MCP_SERVER=1`: `bun expo dev` (the `dev` script sets it).
4. After you start or stop the dev server, reconnect the MCP server in your agent (for example `/mcp` in Claude Code).

Limits: one dev server connection at a time. iOS tools work only on simulators on a macOS host. Docs: https://docs.expo.dev/mcp/index.md

## Rozenite (React Native DevTools plugins)

`bun expo dev` builds `@workspace/rozenite-feature-flags-plugin`, then starts Metro with `WITH_ROZENITE=true`. Without that variable, `metro.config.js` does not load Rozenite. `src/providers/dev-plugins.tsx` connects the plugins. The bridges do nothing in a production bundle.

Use Rozenite for Agents to read and change the running app. Run the commands from `apps/expo` while the app is connected to the dev server:

```bash
bunx rozenite agent domains                                  # list the plugin domains
bunx rozenite agent workspace/feature-flags                  # list the tools and their arguments
bunx rozenite agent workspace/feature-flags list-flags       # list the local Feature Flags
bunx rozenite agent workspace/feature-flags set-override --id designOverlay --enabled true
bunx rozenite skills show core                               # read the agent guide
```

- Feature Flags are DEV-only, like in `apps/spa` (see `apps/spa/docs/adr/0001-local-dev-feature-flags.md`). Define them in `src/lib/feature-flags/registry.ts`. Read them with `useFeatureEnabled(id)` in components and `isFeatureEnabled(id)` elsewhere. Outside DEV, every flag is off.
- The plugin source is in `packages/rozenite-feature-flags-plugin`. After you change its panel, run `bun expo rozenite:build`.
- The `designOverlay` flag mounts the Rozenite overlay (layout grid and rulers). It is off by default.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>`; substitute that for bare `eas` in docs examples. Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `bunx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
