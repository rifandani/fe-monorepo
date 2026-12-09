# Mobile Releases start from Release Tags, through a CI gate, and reuse builds by fingerprint

A **Mobile Release** starts only from a **Release Tag**. A GitHub Actions job first checks that CI passed on the tagged commit. The app uses the `fingerprint` runtime policy, so a Mobile Release makes a **Native Build** only when the native layer changed. Otherwise it publishes an **OTA Update**. Thus we spend EAS build credits only on native changes that pass CI.

This matters because Changesets versions `core`, `expo` and `spa` as one fixed group, so each Release Tag changes the Expo `version`. Also, a tag push does not run `ci.yml`.

## How it runs

1. The `eas` job in `.github/workflows/release.yml` checks that the tagged commit is on `main` and that its `CI` run passed. Then it starts `apps/expo/.eas/workflows/release.yaml` and does not wait.
2. The EAS workflow computes the Android **Runtime Fingerprint**. If a `production` Native Build with that fingerprint exists, it publishes an OTA Update to the `production` channel. If not, it makes a Native Build.
3. The default fingerprint preset ignores the app `version`, so a version change alone keeps the fingerprint.

## Considered Options

- **The Expo GitHub App with `on.push.tags`** — rejected. EAS does not know the CI result, so a tag on a failed commit still uses credits.
- **`runtimeVersion: { policy: "appVersion" }`** (the old setting) — rejected. Each Release Tag makes a new runtime, so each tag makes a Native Build, also for SPA-only releases.
- **Run CI again inside `release.yml`** — rejected. It is slower, and the release workflow would need `security-events: write`. The existing CI result gives the same gate.
- **A mobile-only tag prefix (`expo-v*`)** — rejected. It does not fit the fixed Changesets group, and with fingerprint reuse a SPA-only tag costs only an OTA Update.

## Consequences

- The workflow does not submit to the stores. Store submission needs its own decision.
- EAS environments are the source of truth for env variables. Developers push them one time with `eas env:push` and then only pull. CI never pushes.
- `APP_VARIANT` is an EAS env variable in each environment, not `env` in the `eas.json` build profiles. The fingerprint and update jobs read only the EAS environment. With `APP_VARIANT` in `eas.json`, they would resolve the development App Variant, and the fingerprint would never match the production Native Build.
- `EXPO_TOKEN` is in a GitHub Environment named `eas`, so only the release job can read it.
- A Mobile Release is Android only. The project has no paid Apple Developer account. To add iOS, store the iOS credentials on EAS and add the iOS jobs to `release.yaml`.
