# e2e.com vs Maestro for the expo end-to-end tests

> Research note, updated 2027-01-02 with live Android benchmark results on Apple M2. Question: should fe-monorepo replace its Maestro end-to-end tests for the expo app with [e2e.com](https://e2e.com/?view=agent)? The replacement must be **faster**, **smaller**, and **deterministic**. This file sits outside `docs/` because `bun run check:docs` limits guides under `docs/` (except `docs/adr/`) to 300 words, and the repo has no existing folder for research notes.

## Verdict

**Replace Maestro with e2e.com (`@e2e-dev/mobile`, locator-only, zero AI).** Live benchmarking on the exact same standalone Android release APK reversed our initial pre-benchmark skepticism on speed:

| Requirement | Verdict | Evidence (Mac Android benchmark, N = 5 alternating runs) |
| --- | --- | --- |
| **Faster** | **Yes — 2.88x faster (-65.3%)** | e2e.com median **72.98 s** (69.56–73.85 s) vs Maestro median **210.09 s** (207.36–216.31 s). Ranges do not overlap. Every flow was 2.23x–3.42x faster. |
| **Smaller** | **Tool install: yes (~5.3x smaller). Test code: comparable.** | e2e + `@e2e-dev/mobile` installed to **76 MB** (`node_modules`, 55 packages) on macOS arm64 (83 MB on Linux x64), vs **~400 MB** (`~/.maestro`) plus Java 17+ for Maestro. Test files are 5 TypeScript files + 1 config vs 8 YAML files (157 lines). |
| **Deterministic** | **Yes (100% pass rate, zero AI)** | Both passed **5/5 runs (20/20 tests)**. With locator-only steps, `cache: "off"`, `retries: 0`, and no model configured, e2e.com makes zero model calls and enforces stricter single-match selectors than Maestro. |

## 1. Benchmark Setup & Methodology

- **Host:** Apple M2, 8 CPU cores, 16 GB RAM, macOS 27.2.1 (26B131). Load average during runs: 4.24–9.87 (1m). Runs were strictly interleaved (`M1, E1, M2, E2, M3, E3, M4, E4, M5, E5`) so both runners experienced the same host load and network conditions.
- **Emulator:** Android AVD `Pixel_8_API_35` (`system-images/android-35/google_apis/arm64-v8a/`, Android 15, 4 vCPU, 2 GB RAM, Apple Hypervisor.framework native arm64 acceleration, headless `-no-window -no-audio -no-boot-anim -gpu swiftshader_indirect`).
- **Runtimes & versions:** Node.js v26.13.1, Bun 1.4.5, OpenJDK 21.0.3 (Zulu 21), Maestro CLI 2.13.0, `e2e` 0.26.1, `@e2e-dev/mobile` 0.13.1, `agent-device` 0.21.45.
- **Shared binary:** One standalone Android release APK (`APP_VARIANT=production`, package `com.rifandani.expoapp`, `arm64-v8a`, 41 MB, no Metro / no dev client), built via `expo prebuild --platform android --clean --no-install` and `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a`.
- **Release-build crash uncovered:** `<DevPlugins />` in `apps/expo/src/app/_layout.tsx` rendered unconditionally and crashed standalone release builds at startup (`TypeError: Cannot read property 'BINDING_NAME' of undefined`). Guarding it with `{__DEV__ ? <DevPlugins /> : null}` fixed the crash for both runners.
- **Clean state & parity:** Before every run, the harness ran `adb shell am force-stop com.rifandani.expoapp && adb shell pm clear com.rifandani.expoapp`. All 4 flows (`home`, `login`, `profile`, `unmatched`) and 4 shared subflows were ported 1:1 with deterministic locators only (`getByTestId`, `getByText`), zero AI steps, `workers: 1`, `retries: 0`, `cache: "off"`, `E2E_TELEMETRY_DISABLED=1`. Maestro ran with `IS_DEV=false` and `MAESTRO_DISABLE_UPDATE_CHECK=true`. Both suites hit the real `https://dummyjson.com` API (6 login requests + profile fetches per full run).

## 2. Benchmark Results (N = 5 alternating runs per runner)

| Metric | Maestro 2.13.0 | e2e.com 0.26.1 (`@e2e-dev/mobile` 0.13.1) | Comparison |
| --- | --- | --- | --- |
| **Suite wall-clock median** | **210.09 s** | **72.98 s** | **e2e 2.88x faster (-65.3%)** |
| Suite wall-clock min – max | 207.36 – 216.31 s | 69.56 – 73.85 s | Non-overlapping |
| Runner-reported duration median | ~198.98 s (sum of flows) | 67.00 s (`report.json`) | e2e 2.97x faster |
| Pass rate (runs / tests) | 5/5 (100%, 20/20) | 5/5 (100%, 20/20) | Tied |
| CLI `--version` (cold / warm) | 2,461 ms / 1,097–1,163 ms | 291 ms / 206–211 ms | e2e ~5.5x faster |
| Install size on macOS disk | ~400 MB (`~/.maestro`) + JDK 21 | 76 MB (`node_modules`, 55 pkgs) | e2e ~5.3x smaller |

### Per-Flow Breakdown (median of 5 runs)

| Flow | Maestro median (min–max) | e2e.com median (min–max) | Speedup |
| --- | --- | --- | --- |
| `unmatched` | 9.40 s (9.09–9.99 s) | 4.21 s (4.16–4.48 s) | **2.23x** |
| `login` | 50.26 s (49.34–50.91 s) | 14.71 s (14.26–15.31 s) | **3.42x** |
| `home` | 54.15 s (53.77–54.37 s) | 17.01 s (16.43–17.41 s) | **3.18x** |
| `profile` | 85.17 s (83.80–87.83 s) | 29.15 s (28.39–29.70 s) | **2.92x** |

### Limiter Analysis (Runner Overhead vs App/Network Time)

From Maestro's `commands.json` and e2e.com's `report.json` on a full run against the same APK and emulator:

| Step category | Maestro (time / count) | e2e.com (time / count) | Notes |
| --- | --- | --- | --- |
| Taps + text input + erase | **187.6 s** (43 taps 130.7 s, 18 inputs 30.7 s, 6 erases 26.2 s) | **39.5 s** (49 locator actions) | Primary limiter: Maestro's ~3.04 s/tap UI-settle + 50-backspace `eraseText` |
| Assertions | 10.7 s (50 assertions) | 15.0 s (50 assertions) | Includes waiting on `dummyjson.com` API responses |
| App clearState + launch | 6.9 s (4 launches) | 10.3 s (4 launches) | Shared app cold-start time |
| Swipes | 5.1 s (3 swipes) | 1.2 s (3 swipes) | Bottom-sheet dismissal in `profile` |
| CLI startup/teardown | ~11.1 s (JVM + Maestro CLI) | ~6.0 s (Node CLI + daemon IPC) | Run 1 included cold `agent-device` daemon start (~1–2 s) |

Almost the entire **137 s gap** is Maestro's per-command settle, typing, and erase overhead rather than app launch or network time.

## 3. What e2e.com Is (Primary Sources)

- **Framework:** Open source (Apache-2.0) TypeScript end-to-end test runner for web, iOS, Android, and desktop ([agent view](https://e2e.com/?view=agent), [LICENSE](https://github.com/e2e-inc/e2e/blob/main/LICENSE), [enterprise](https://e2e.com/enterprise.md)). Runs locally or on your own CI; nothing is sent to e2e servers (model providers receive requests only if AI agent steps are used).
- **Mobile engine:** `@e2e-dev/mobile` drives iOS simulators, Android emulators, and connected phones via Callstack's MIT-licensed `agent-device` ([mobile docs](https://e2e.com/docs/mobile.md)). Reads React Native `testID` on both platforms via `getByTestId`.
- **Determinism:** Locator-only tests make zero model calls ([compare: Maestro](https://e2e.com/compare/maestro.md)). Unlike Maestro's case-insensitive regex first-match behavior, `e2e` matches exact strings and fails on ambiguous matches ([migration guide](https://e2e.com/docs/migrate/maestro.md)).
- **Maturity & runtime:** Went public on 2026-10-01 ([Rocket.Chat case study](https://e2e.com/case-studies/rocket-chat.md)); current versions (`e2e` 0.26.1, `@e2e-dev/mobile` 0.13.1) are pre-1.0 ([npm registry](https://registry.npmjs.org/@e2e-dev/mobile)). Requires Node.js 24.8+ (or 22.22.3+); `@e2e-dev/mobile` is not yet verified on the Bun runtime directly ([CLI reference](https://e2e.com/docs/reference/cli#bun)), though Bun executes the CLI's `node` shebang on Node.js.
- **Web context:** The spa uses Vitest browser mode with Playwright ([ADR-0007](../../../docs/adr/0007-route-tests-run-in-vitest-browser-mode.md)); Maestro was used only by `apps/expo`. See [ADR-0019](../../../docs/adr/0019-expo-e2e-tests-use-e2e-mobile.md) for the recorded adoption decision.

## 4. Caveats

- **Android only:** iOS simulator was not benchmarked.
- **Real network:** Both suites hit `https://dummyjson.com`. Interleaving canceled drift and variance stayed tight (<4.5% Maestro, <6% e2e.com), but network latency is included in both totals.
- **Standalone release APK:** Dev-client / Metro startup was excluded so the runner was the only variable; dev-client runs add fixed Metro startup time to both runners.
- **Pre-1.0 churn:** `e2e` and `@e2e-dev/mobile` are pre-1.0 (e.g., `@e2e-dev/mobile` 0.13.0 changed `getByText` matching); exact versions are pinned in `apps/expo/package.json`.
- **Strict selectors:** `Username` and `Password` matched both label and container nodes on Android, requiring `.first()` in the ported tests.
