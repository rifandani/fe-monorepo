# Mobile Releases start from Release Tags, through a release gate, and reuse builds by fingerprint

A **Mobile Release** starts only from a **Release Tag**. A GitHub Actions job first checks the release gate on the tagged commit. The app uses the `fingerprint` runtime policy, so a Mobile Release makes a **Native Build** only when the native layer changed. Otherwise it publishes an **OTA Update**. Thus we spend EAS build credits only on native changes that pass the gate.

This matters because Changesets versions `core`, `expo` and `spa` as one fixed group, so each Release Tag changes the Expo `version`. Also, a tag push does not run `ci.yml`.

## How it runs

1. The `gate` job in `.github/workflows/release.yml` checks that the tagged commit is on `main`, and then runs the release gate (below). The GitHub Release job and the `eas` job both depend on it. The `eas` job then starts `apps/expo/.eas/workflows/release.yaml` and does not wait.
2. The EAS workflow computes the Android **Runtime Fingerprint**. If a `production` Native Build with that fingerprint exists, it publishes an OTA Update to the `production` channel. If not, it makes a Native Build.
3. The default fingerprint preset ignores the app `version`, so a version change alone keeps the fingerprint.

## The release gate

`product.md` says that `ci`, `e2e`, `security` and `dast` pass before each release, so the **Release Gate** reads all four. It uses the existing results and does not run the checks again.

`scripts/release/release-gate-core.ts` decides; `scripts/release/release-gate.ts` (`bun run check:release --sha <sha>`) gets the runs with `gh`, waits, and prints the result.

| Workflow | Run that counts | Pass | Wait | Stop |
| --- | --- | --- | --- | --- |
| `ci`, `e2e`, `security` | The latest run on `main` for the release commit | Success | Not complete, or no run yet | Each other conclusion, also cancelled and skipped |
| `dast` | The latest complete run on `main`, for any commit | Success | Never | Each other conclusion, but not skipped |

- A skipped DAST run, or no DAST run, gives a note and not a stop. A fork with no scan target can release.
- The gate lists each reason in one run, with the workflow, its conclusion and its run URL.
- A wait becomes a stop after `RELEASE_GATE_TIMEOUT_MINUTES` (30 in `release.yml`, shorter than the 40-minute job limit). A missing result never counts as a pass.
- The `/release` skill runs the same gate on the head of `main` before it changes versions.
- When the gate stops after the tag push, the tag exists but there is no GitHub Release and no Mobile Release. If a re-run of the failed workflow can become green, re-run the failed jobs of the release workflow. If the code must change, make a new patch version. Do not move the tag.

## Considered Options

- **Look up only the `CI` run** (the earlier gate) — dropped. v1.3.0 was released while `e2e` failed on its commit (issue #258).
- **The Expo GitHub App with `on.push.tags`** — rejected. EAS does not know the CI result, so a tag on a failed commit still uses credits.
- **`runtimeVersion: { policy: "appVersion" }`** (the old setting) — rejected. Each Release Tag makes a new runtime, so each tag makes a Native Build, also for SPA-only releases.
- **Run the checks again inside `release.yml`** — rejected. It is slower, and the release workflow would need `security-events: write`. The existing results give the same gate.
- **A mobile-only tag prefix (`expo-v*`)** — rejected. It does not fit the fixed Changesets group, and with fingerprint reuse a SPA-only tag costs only an OTA Update.

## Consequences

- The workflow does not submit to the stores. Store submission needs its own decision.
- EAS environments are the source of truth for env variables. Developers push them one time with `eas env:push` and then only pull. CI never pushes.
- `APP_VARIANT` is an EAS env variable in each environment, not `env` in the `eas.json` build profiles. The fingerprint and update jobs read only the EAS environment. With `APP_VARIANT` in `eas.json`, they would resolve the development App Variant, and the fingerprint would never match the production Native Build.
- `EXPO_TOKEN` is in a GitHub Environment named `eas`, so only the release job can read it.
- A Mobile Release is Android only. The project has no paid Apple Developer account. To add iOS, store the iOS credentials on EAS and add the iOS jobs to `release.yaml`.
