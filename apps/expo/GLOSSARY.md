# Expo

Expo / React Native mobile app.

## Language

(See [core](../../packages/core/GLOSSARY.md) for Locale, Device Locale, Message Catalog, Translation Key, Translation Provider.)

### Releases

**Release Tag**: A `v*` git tag that marks one version of the whole monorepo, and the start of a **Mobile Release**. _Avoid_: Version tag, mobile tag

**Release Gate**: The check that a commit can be released: `ci`, `e2e` and `security` passed on that commit on `main`, and the latest complete `dast` run passed. It runs before a **Release Tag** is made and again before each **Mobile Release** and GitHub Release. _Avoid_: CI gate, release check

**Mobile Release**: What a **Release Tag** produces for the app, per platform: either a **Native Build** or an **OTA Update**, never both. _Avoid_: Deploy, ship, rollout

**Native Build**: A signed, installable app binary for one platform, made for one **Runtime Fingerprint**. _Avoid_: Binary, compile, artifact

**OTA Update**: A new JavaScript bundle and its assets, sent to installed **Native Builds** that have the same **Runtime Fingerprint**. _Avoid_: Hot update, code push

**Runtime Fingerprint**: The hash of the app's native layer. **Native Builds** and **OTA Updates** with the same fingerprint are compatible. _Avoid_: Runtime version, native version

**App Variant**: The identity of an installed app (`development`, `preview` or `production`): its name, bundle ID, icon and scheme. Variants install side by side on one device. _Avoid_: Flavor, build type, environment
