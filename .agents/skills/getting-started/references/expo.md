# Expo setup

Read this reference only when the user keeps Expo. Paths are relative to `apps/expo` unless marked as repo root.

## App and EAS identity

Ask for the display name, bundle identifier, URL scheme, Expo owner, project slug, and whether to create or link an EAS project. Collect an existing EAS project ID when available. Use the EAS setup instructions in the app README for account login and `eas init`. Apply the external-service authorization rules in the main skill before creating or linking a project.

- `app.config.ts`: set `EAS_PROJECT_ID`, `PROJECT_SLUG`, `OWNER`, `APP_NAME`, `BUNDLE_IDENTIFIER`, and `SCHEME`. The project ID also supplies EAS Update URLs; verify those derived values.
- Preserve consistent development, preview, and production suffixes for names, bundle IDs, and schemes.
- Replace or remove the template `appleTeamId` and app-group examples with the user's values when applicable.
- `package.json`: update `MAESTRO_APP_ID` in `test:dev` and `test:prod`, and the template temporary directory in `ios:sim:install`.
- `README.md`: update bundle IDs in uninstall and Maestro commands and the matching simulator-install temporary directory.
- `eas.json`: collect `submit.production` values when the user is ready for store submission. Otherwise mark store configuration as deferred. Setup does not include publishing a build.

## Marketing context

Invoke the `app-marketing-context` skill after the app identity is set. It writes the root `app-marketing-context.md`, which the ASO and app marketing skills read first. Seed its sections from answers that you already have, and ask the user only for the gaps:

- **App Overview:** the display name, the bundle identifier as the Google Play package name, and the platforms. For an app without a store listing, write "not yet launched" and mark the Apple numeric App ID as pending.
- **Value Proposition:** Vision, Users, and Core features of the root `product.md`.
- **Goals:** Success metrics of the root `product.md`.
- **Markets:** the languages in repo root `packages/core/src/i18n/locales/`.

## App links (optional)

Offer this only when the user keeps both apps and has a production domain and store accounts. Otherwise mark it as deferred. The template has no association files, because they need real IDs. The result: an `https://` link opens the app, and on iOS the website and the app share saved passwords.

- Collect the Apple Team ID and the Android SHA-256 fingerprints: the EAS key from `eas credentials -p android`, and the Google Play App Signing key from Play Console.
- `apps/spa/public/.well-known/apple-app-site-association`: JSON with no file extension. Put `<TEAM_ID>.<BUNDLE_IDENTIFIER>` in `applinks.details[].appIDs` and in `webcredentials.apps`. List only the paths that exist in both apps.
- `apps/spa/public/.well-known/assetlinks.json`: the package name and the fingerprints, with the relation `delegate_permission/common.handle_all_urls`.
- `apps/spa/vercel.json`: set `Content-Type: application/json` for `/.well-known/apple-app-site-association`.
- `app.config.ts`: add `ios.associatedDomains` (`applinks:<domain>` and `webcredentials:<domain>`) and `android.intentFilters` with `autoVerify: true`. Use only the bundle IDs that the two files list.

Follow the Expo guides for [iOS](https://docs.expo.dev/linking/ios-universal-links/) and [Android](https://docs.expo.dev/linking/android-app-links/). Deploy the SPA first, then check that each URL returns 200 with `application/json` and no redirect, then build the native app. Apple reads the file through its CDN, so a change can take 24 hours to reach it, and an installed app checks again approximately once each week.

## Storage, text, and assets

- `src/lib/layers/mmkv.ts` and `mmkv.unit.test.ts`: replace the template `encryptionKey` value with the selected project-specific storage value. For an app already in use, account for existing encrypted data before changing it.
- Repo root `packages/core/src/i18n/locales/en-US.ts` and `id-ID.ts`: set `appName` to the chosen display name.
- Replace `src/shared/assets/icons/*`, including development and preview icons and the splash image, with supplied assets.
- Set splash and adaptive-icon `backgroundColor` in `app.config.ts` to match the assets.

## API and test data

Ask whether to keep DummyJSON or use the user's API. Coordinate shared changes with SPA setup when both apps remain.

- `.env.example` and the EAS project environment: set `EXPO_PUBLIC_API_BASE_URL` for the selected API. Use the EAS project environment as the source of truth for Expo local environment files. Follow the existing pull scripts; keep the SPA's separate local-to-CI flow intact.
- Repo root `packages/core/src/lib/{auth,cdn,http}/` and app `src/features/user/`: adapt endpoints and schemas after inspecting the API contract.
- `.maestro/shared/_login.yaml` and `.maestro/flows/profile.yaml`: update the test user and email for the selected API.
- `.maestro/flows/home.yaml`: update the display-name text from `appName`.

Run affected storage, locale, and API tests. Inspect resolved Expo config for all three variants and check asset paths. Run native or Maestro checks when a device or simulator is available; list checks that remain pending.
