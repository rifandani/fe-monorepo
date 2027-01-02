# @workspace/expo

## 📦 Prerequisite

- Java 17+ (as of Expo SDK 50)
- Install EAS CLI globally using `npm i -g eas-cli`
- **Don't use VPN**, or `fetch` will not work

> References:
>
> - [Expo](https://docs.expo.dev/get-started/set-up-your-environment/)
> - [React Native](https://reactnative.dev/docs/set-up-your-environment)

### Setup EAS

> Full list of [EAS CLI commands](https://github.com/expo/eas-cli/blob/main/packages/eas-cli/README.md)

```bash
# login into EAS account
eas login # then, follow the instructions
```

```bash
# init a new EAS project (this will create a `extra.eas.projectId` and also project slug)
eas init
```

### Environment Variables

> The EAS project env is the source of truth. Pull it into your local env files. Do not edit local env files and push them back, except for the one-time seed below. CI never pushes env vars.

- `.env.example` only shows the available env variables. Nothing reads it.
- Each EAS environment (`development`, `preview`, `production`) must set:
  - `APP_VARIANT` (plaintext): `development`, `preview` or `production`. It must be in the EAS env, not in `eas.json`, because the fingerprint and update jobs read only the EAS env.
  - `EXPO_PUBLIC_API_BASE_URL` (plaintext): for example `https://dummyjson.com`. The app fails at startup if it is not a valid URL.
- One-time seed: write `.env.development`, `.env.preview` and `.env.production` in `apps/expo`, then run `bun env:push:dev`, `bun env:push:preview` and `bun env:push:prod`. Delete the files after the push. `env:push` makes `EXPO_PUBLIC_*` variables plaintext and other variables (such as `APP_VARIANT`) sensitive. Sensitive also works, but you can change `APP_VARIANT` to plaintext in the Expo dashboard.
- To change the app environment, run `bun env:pull:dev`, `bun env:pull:preview` or `bun env:pull:prod`.

## ♻️ How to upgrade?

If there are any new versions of Expo SDK, please check the corresponding changelog first (refer to the "Deprecations, renamings, and removals" section above for breaking changes that are most likely to impact our app), most of the time here's how to upgrade the app to the next versions:

```bash
# Upgrade Expo to the latest SDK, then align the other dependencies with it
bunx expo install expo@latest
bunx expo install --fix

# Check for any possible known issues
bun expo doctor

# Next, in `eas.json` file, update `cli.version` to the new version of `eas-cli` global package
# Next, upgrade xcode / android studio if needed
# Next, run `bun run prebuild` to regenerate native project (android and ios folders)
# Next, run `bun build:android:dev:local` or `bun build:ios:dev-sim:local` to create a local development build
```

## 💻 Development

Every single time you change the `app.json` file / install native libraries, you need to re-generate native project (CNG) using:

```bash
# cd into the expo directory (this is for better terminal logging)
cd apps/expo

# regenerate native project from scratch, then create a development build
bun prebuild && bun build:android:dev:local
bun prebuild && bun build:ios:dev-sim:local # for ios simulator
```

After that, install the app to your android device/simulator and start the app:

```bash
# run the app
bun dev
```

Or, we can straight forward doing prebuild -> create a development build -> runs the app on connected android device/simulator, all at once with single command:

```bash
# uninstall the app from the device/simulator if it's installed
adb uninstall com.rifandani.expoapp.development # or .preview, or com.rifandani.expoapp
xcrun simctl uninstall booted com.rifandani.expoapp.development # or .preview, or com.rifandani.expoapp

# prebuild + create development build + install the app to the device/simulator
bun android
bun ios # for ios simulator
```

Everytime we change the app icon, we need to clean re-build the app.

```bash
# clean re-build the app
bun prebuild
```

## 🔨 Build

### Development Build

Development Build requires a "development build" app and a development server to be running. There are 2 build profiles, `development` and `development-simulator`. For further details, please check `eas.json` file.

> Every env requires different keystores, because it counts as different app id

```bash
# kickoff EAS build for android
bun build:android:dev

# kickoff EAS build for ios (iphone device)
# requirements: https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/
# - Apple Developer Account (paid $99/year) credentials for signing the app as each build needs to be signed to verify that the app comes from a trusted source
# - Developer Mode activated on iOS 16 and higher. https://docs.expo.dev/guides/ios-developer-mode/
bun build:ios:dev
```

If you want to opt-out of EAS cloud build, you can [run the build locally](https://docs.expo.dev/build-reference/local-builds/).

```bash
# this will create a .apk file in the root directory
bun build:android:dev:local

# this will create a .tar.gz file in the root directory
bun build:ios:dev:local # for ios device (requires apple developer account)
bun build:ios:dev-sim:local # for ios simulator
```

If we run `bun build:ios:dev-sim:local`, you will get a `build-*.tar.gz` file. We can't just drag it to the simulator, because it's not a valid app file. To install the app to the iOS simulator:

```bash
# this will extract the `build-*.tar.gz` file into /tmp/fe-monorepo-expo folder and install the app to the iOS simulator
bun ios:sim:install
```

### Preview Build

This build often referred as "internal distribution" which can be distributed to Google Play Beta (android) and TestFlight (iOS). [Reference](https://docs.expo.dev/tutorial/eas/internal-distribution-builds/).

```bash
# kickoff EAS build for android
bun build:android:preview

# kickoff EAS build for ios (iphone device, requires apple developer account)
bun build:ios:preview
```

If you want to opt-out of EAS cloud build, you can run the build locally.

```bash
# this will create a .apk file in the root directory
bun build:android:preview:local

# this will create a .app file in the root directory (can't be installed directly on ios device)
bun build:ios:preview:local # (iphone device, requires apple developer account)
```

### Production Build

Production builds must be installed through their respective app stores. They cannot be installed directly on your Android Emulator or device, or iOS Simulator or device.

A production Android build has a `.aab` format which is optimized for distribution on the Google Play Store. Unlike `.apk` builds, `.aab` files can only be distributed and installed through the Google Play Store.

A production iOS build is optimized for Apple's App Store Connect, which allows distributing builds to testers with TestFlight and public end users through the App Store. This build type cannot be side-loaded on a simulator or device and can only be distributed through App Store Connect.

```bash
# kickoff EAS build for android
bun build:android:prod

# kickoff EAS build for ios (requires apple developer account)
bun build:ios:prod
```

If you want to opt-out of EAS cloud build, you can run the build locally.

```bash
# this will create a .aab file in the root directory (can't be installed directly on android emulator/device)
bun build:android:prod:local

# this will create a .ipa file in the root directory (can't be installed directly on ios simulator/device)
bun build:ios:prod:local # (requires apple developer account)
```

### Analyze Build Bundle Size

```bash
# analyze Javascript bundle size mimicking the production build
# this will start the dev server. Click `shift+m` on the terminal and choose to open expo-atlas. This will open a new tab on the browser.
bun analyze
```

## 🔄 Updates

EAS Update is a hosted service that serves updates for projects using the `expo-updates` library. Updates for own non-native pieces (such as JS, styling, and images) over-the-air (OTA).

```bash
# send OTA update to preview environment
bun update:preview

# send OTA update to production environment
bun update:prod
```

## 📨 Submission

To publish and distribute an app on the Google Play Store, we need [Google Play Developer Account, Google Service Account key, Production build profile](https://docs.expo.dev/tutorial/eas/android-production-build/). To publish and distribute an app on the Apple App Store, we need [Apple Developer account, Production build profile](https://docs.expo.dev/tutorial/eas/ios-production-build/).

[Best practices for submitting your app to the app stores](https://docs.expo.dev/distribution/app-stores/).

```bash
# submit the app to the Google Play Store
bun submit:android

# submit the app to the Apple App Store
bun submit:ios
```

[Best practices for reducing bundle size](https://docs.expo.dev/distribution/app-size/#optimizing-app-size):

- [Android](https://developer.android.com/topic/performance/reduce-apk-size)
- [iOS](https://developer.apple.com/documentation/xcode/reducing-your-app-s-size)

## 🧪 Testing

End to end testing is done with maestro (CLI v2, requires Java 17 or higher). Follow their [installation steps](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli) to install maestro CLI. To update it, run the install script again. We can't run test on regular CI like github actions, because we need to have a physical device/simulator to run the test.

> Note: As of 18 May 2025, Maestro does not support physical iOS devices

```bash
# run end to end test on development variant
bun test:dev

# run end to end test on production variant
bun test:prod

# check the syntax of all flow files (no device needed)
bun test:check
```

To help us write and debug Maestro Flows better, use the [Maestro Studio desktop app](https://studio.maestro.dev/MaestroStudio.dmg). Maestro CLI v2 does not include `maestro studio` anymore.

> Note: Do not run Maestro Studio and `bun test:dev` at the same time. It causes "(Unable to launch app com.rifandani.expoapp.development: null)".

## ⏳ EAS Workflow

A **Release Tag** (`v*`) starts a **Mobile Release** (see [ADR-0014](../../docs/adr/0014-mobile-releases-start-from-release-tags.md)):

1. The `eas` job in `.github/workflows/release.yml` checks that the tagged commit is on `main` and that its `CI` run succeeded. If not, it stops and uses no EAS credits.
2. It starts `.eas/workflows/release.yaml` with `eas workflow:run` and does not wait for it. The job summary links to the run on expo.dev.
3. The EAS workflow runs for Android only, because the project has no paid Apple Developer account for iOS signing. It computes the Android Runtime Fingerprint. If a `production` build with that fingerprint exists, it publishes an OTA Update to the `production` channel. If not, it makes a new `production` Native Build. It does not submit to the stores.

One-time setup:

- Create an Expo robot user with the Developer role and an access token for it. Store the token as the `EXPO_TOKEN` secret in a GitHub Environment named `eas`.
- Store the Android signing credentials on EAS: `eas credentials:configure-build -p android -e production` (done). To add iOS later, get a paid Apple Developer account, run `eas credentials:configure-build -p ios -e production`, and add the iOS jobs back to `.eas/workflows/release.yaml`.
- Seed the EAS environments (see [Environment Variables](#environment-variables)).

```bash
# run manually (uploads your local project)
eas workflow:run .eas/workflows/release.yaml -F release_tag=manual
```
