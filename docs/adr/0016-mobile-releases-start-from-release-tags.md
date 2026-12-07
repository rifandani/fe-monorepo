# Mobile Releases start from Release Tags, through a CI gate, and reuse builds by fingerprint

A **Mobile Release** of `apps/expo` starts only from a **Release Tag** (`v*`). The `Release` GitHub Actions workflow (`.github/workflows/release.yml`) checks that the tagged commit is on `main` and that the `CI` workflow run for that commit succeeded. Only then does it start the EAS workflow `apps/expo/.eas/workflows/release.yaml` with `eas workflow:run`. It does not wait for the EAS run to finish. The EAS workflow computes the **Runtime Fingerprint** for each platform. If a `production` **Native Build** with that fingerprint already exists, it publishes an **OTA Update** to the `production` channel. If not, it makes a new Native Build. The app uses `runtimeVersion: { policy: "fingerprint" }`, and the fingerprint ignores the app `version` field.

The goal is to spend EAS build credits only on native changes that pass CI. Two facts make the obvious setups wrong for this repo:

- Changesets versions `core`, `expo` and `spa` as one **fixed** group, so every Release Tag bumps the Expo `version`, even when only the SPA changed.
- A tag push does not run `ci.yml`, so nothing checks the tagged commit unless the release job looks up its CI result.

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
