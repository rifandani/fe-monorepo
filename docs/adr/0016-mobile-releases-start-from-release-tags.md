# Mobile Releases start from Release Tags, through a CI gate, and reuse builds by fingerprint

> Recorded on 2026-12-07, because the Expo app had EAS workflows that nothing ran, and every build was started by hand.

A **Mobile Release** starts only from a **Release Tag**, through a GitHub Actions job that first checks that CI passed on the tagged commit, and the app uses the `fingerprint` runtime policy so a Mobile Release makes a **Native Build** only when the native layer changed. We spend EAS build credits only on native changes that pass CI, because Changesets versions `core`, `expo` and `spa` as one fixed group (every Release Tag bumps the Expo `version`) and a tag push does not run `ci.yml`.

## How it runs

1. The `eas` job in `.github/workflows/release.yml` checks that the tagged commit is on `main` and that its `CI` run succeeded. Then it starts `apps/expo/.eas/workflows/release.yaml` with `eas workflow:run` and does not wait.
2. The EAS workflow computes the Android **Runtime Fingerprint**. If a `production` Native Build with that fingerprint exists, it publishes an **OTA Update** to the `production` channel. If not, it makes a new Native Build.
3. The default `balanced` fingerprint preset ignores the app `version`, so a version bump alone keeps the fingerprint.

## Considered Options

- **Expo GitHub App with `on.push.tags` in the EAS workflow.** Rejected. EAS starts the run without knowing the GitHub CI result, so a tag on a red commit still uses credits. It also needs the GitHub App installed on the repo and a base directory set for the monorepo.
- **`runtimeVersion: { policy: "appVersion" }`** (the old setting). Rejected. With fixed versioning, each Release Tag makes a new runtime, so no existing build ever matches and every tag makes two Native Builds, including SPA-only releases.
- **Run all of CI again inside `release.yml` (`workflow_call`).** Rejected. It is slower, and the zizmor job needs `security-events: write` in the release workflow. Looking up the existing CI result gives the same gate.
- **A mobile-only tag prefix (`expo-v*`).** Rejected. It does not fit the fixed Changesets group, and with fingerprint reuse a SPA-only Release Tag costs only an OTA Update.

## Consequences

- Native Builds made before this change (runtime `1.2.0`) do not get OTA Updates from fingerprint runtimes. This was accepted because no store users had those builds.
- The workflow does not submit to the stores. `submit.production` in `eas.json` is empty, and store submission needs its own decision.
- EAS environments (`development`, `preview`, `production`) are the source of truth for env vars. Developers seed them one time with `eas env:push` and then only pull. CI never pushes env vars.
- `APP_VARIANT` is an EAS env var in each environment, not `env` in the `eas.json` build profiles. The fingerprint and update jobs, and a local `eas update --environment production`, read only the EAS environment. If `APP_VARIANT` came from `eas.json`, those jobs would resolve the development **App Variant**, and their Runtime Fingerprint would never match the production Native Build.
- `EXPO_TOKEN` is the access token of an Expo robot user. It is stored in a GitHub Environment named `eas`, so only the release job can read it.
- A Mobile Release is Android only. The project has no paid Apple Developer account, so EAS cannot sign iOS store builds. To add iOS, store the iOS credentials on EAS and add the `get-build`, `build` and `update` jobs for iOS to `release.yaml`.
