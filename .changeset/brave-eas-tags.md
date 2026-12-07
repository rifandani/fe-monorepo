---
"@workspace/core": minor
"@workspace/expo": minor
"@workspace/spa": minor
"@workspace/typescript-config": minor
---

Start EAS Mobile Releases from release tags. A `v*` tag runs a CI-gated GitHub Actions job that starts an Android-only EAS workflow: it makes a production build when the native fingerprint changed, and otherwise publishes an OTA update to the production channel. Use the fingerprint runtime policy, keep env vars in EAS environments (with `env:push` scripts to seed them), and use bun 1.4.5 in CI and EAS.
