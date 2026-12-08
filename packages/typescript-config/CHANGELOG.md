# @workspace/typescript-config

## 1.4.0

No changes in this release.

## 1.3.0

### Minor Changes

- 625dfa8: Start EAS Mobile Releases from release tags. A `v*` tag runs a CI-gated GitHub Actions job that starts an Android-only EAS workflow: it makes a production build when the native fingerprint changed, and otherwise publishes an OTA update to the production channel. Use the fingerprint runtime policy, keep env vars in EAS environments (with `env:push` scripts to seed them), and use bun 1.4.5 in CI and EAS.

## 1.2.0

### Minor Changes

- Move spa and expo to the Effect ecosystem. Run the Session lifecycle on an XState v6 machine with Session Refresh, cross-tab Session sync, retry safety, failure classes and telemetry delivery. Add property tests and Session Model Tests. Add new lint rules, a hook-bypass guard and runtime validation. Turn on exactOptionalPropertyTypes and bump dependencies.

## 1.1.2

### Patch Changes

- Update workspace dependencies and tooling.

## 1.1.1

### Patch Changes

- Maintenance: dependency bumps (Vitest 5, MSW 3, React 19.3) and repo/tooling updates.

## 1.0.0

### Major Changes

- First release using changeset
