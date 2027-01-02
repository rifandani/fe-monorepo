# Expo end-to-end tests use e2e with deterministic locators

> Recorded on 2027-01-02, after benchmarking `e2e` (`@e2e-dev/mobile`) against Maestro on the expo standalone Android release build.

The expo end-to-end suite runs with `e2e` and `@e2e-dev/mobile` in TypeScript (`apps/expo/e2e/` and `apps/expo/e2e.config.ts`), replacing the YAML Maestro suite (`apps/expo/.maestro/`). Tests use deterministic locators (`getByTestId`, `getByText`) and `expect` assertions only, with no AI agent steps and no configured model.

## Rules

- **No AI steps in the suite.** `cache` stays `"off"`, `retries` stays `0`, and no `agents` block is configured in `e2e.config.ts`. Every step is a deterministic locator action or assertion.
- **One worker per device.** `workers` stays `1` so one local simulator or emulator runs the suite in order without device contention.
- **Run on Node.js.** The `e2e` CLI carries a `node` shebang, so `bun expo test:dev`, `bun expo test:prod`, and `bun expo test:doctor` execute it on Node.js (the repo requires Node 26 or newer). `@e2e-dev/mobile` is not yet verified on the Bun runtime directly.
- **Exact versions.** `e2e` and `@e2e-dev/mobile` are pre-1.0, so `apps/expo/package.json` pins exact versions.
- **Strict selectors.** Unlike Maestro, `e2e` fails on ambiguous text matches. Use `testID` where available and `.first()` only when a label and its container share the same text node.

## Evidence

Measured on an Apple M2 Mac against the same 41 MB standalone Android release APK (`com.rifandani.expoapp`, `arm64-v8a`) on `Pixel_8_API_35` (Android 15), 5 alternating runs per runner with clean app state before each run:

- **Speed:** `e2e` median **72.98 s** (69.56–73.85 s) vs Maestro median **210.09 s** (207.36–216.31 s) — **2.88x faster** (-65.3% wall-clock time). Every individual flow was 2.2x–3.4x faster. Maestro spent 187.6 s across 43 taps (~3.04 s/tap UI-settle overhead), 18 text inputs, and 6 erases; `e2e` ran all 49 locator actions in 39.5 s (~0.81 s/action).
- **Determinism:** Both passed 5/5 runs (20/20 tests each).
- **Tool footprint:** `e2e` + `@e2e-dev/mobile` installed to **76 MB** in `node_modules` (55 packages) on macOS arm64, vs **~400 MB** for Maestro CLI plus Java 21.

## Considered Options

- **Keep Maestro.** Rejected. Nearly 3x slower on the exact same flows, requires a separate Java 17+ and 400 MB CLI install outside the workspace, and uses YAML instead of TypeScript.
- **Detox.** Rejected. Requires a separate instrumented native build step and gray-box setup, adding build complexity.
- **`e2e` with AI agent steps and replay cache.** Rejected for this suite. The 4 flows are short and have `testID`s; model calls add latency, cost, and nondeterminism without benefit here.

## Consequences

- Developers no longer need Maestro CLI or Java installed just to run mobile end-to-end tests; Xcode (iOS) or Android SDK (Android) is still required, so the suite stays local and outside GitHub Actions.
- `e2e` and `@e2e-dev/mobile` are pre-1.0 dependencies in `apps/expo/package.json` and may need minor selector updates on upgrades.
- Full benchmark data and caveats are recorded in [`apps/expo/research/e2e-com-vs-maestro.md`](../../apps/expo/research/e2e-com-vs-maestro.md).
