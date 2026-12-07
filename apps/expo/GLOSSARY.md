# Expo

Expo / React Native mobile app.

## Language

(See [core](../../packages/core/GLOSSARY.md) for Locale, Device Locale, Message Catalog, Translation Key, Translation Provider.)

### Releases

**Release Tag**: A `v*` git tag that marks one version of the whole monorepo. It is the only thing that starts a **Mobile Release**. _Avoid_: Version tag, mobile tag

**Mobile Release**: What a **Release Tag** produces for the app, per platform: either a **Native Build** or an **OTA Update**, never both. _Avoid_: Deploy, ship, rollout

**Native Build**: A signed, installable app binary for one platform, made for one **Runtime Fingerprint**. _Avoid_: Binary, compile, artifact

**OTA Update**: A new JavaScript bundle and its assets, sent to installed **Native Builds** that have the same **Runtime Fingerprint**. _Avoid_: Hot update, code push

**Runtime Fingerprint**: The hash of the app's native layer. It decides whether a **Mobile Release** needs a new **Native Build** or can be an **OTA Update**. _Avoid_: Runtime version, native version

**App Variant**: The identity of an installed app (`development`, `preview` or `production`): its name, bundle ID, icon and scheme. Variants install side by side on one device. _Avoid_: Flavor, build type, environment
