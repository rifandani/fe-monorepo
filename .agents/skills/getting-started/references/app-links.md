# App links

Read this reference only when the user wants `https://` links that open the app. On iOS, the website and the app then also share saved passwords. Paths are relative to the repo root.

The template has no association files, because they need real IDs. Collect these values first:

- The Apple Team ID.
- The SHA-256 fingerprint of the EAS key, from `eas credentials -p android`.
- The SHA-256 fingerprint of the Google Play App Signing key, from Play Console.

## Website files

- `apps/spa/public/.well-known/apple-app-site-association`: JSON with no file extension. Put `<TEAM_ID>.<BUNDLE_IDENTIFIER>` in `applinks.details[].appIDs` and in `webcredentials.apps`. List only the paths that exist in both apps.
- `apps/spa/public/.well-known/assetlinks.json`: the package name and the fingerprints. Use the relation `delegate_permission/common.handle_all_urls`.
- `apps/spa/vercel.json`: set `Content-Type: application/json` for `/.well-known/apple-app-site-association`.

## App config

In `apps/expo/app.config.ts`, use only the bundle IDs that the website files list:

- `ios.associatedDomains`: `applinks:<domain>` and `webcredentials:<domain>`.
- `android.intentFilters`: the domain and the shared paths, with `autoVerify: true`.

The Expo guides show the full format for [iOS](https://docs.expo.dev/linking/ios-universal-links/) and [Android](https://docs.expo.dev/linking/android-app-links/).

## Order

1. Deploy the SPA.
2. Check each file URL. It must return 200 with `application/json` and no redirect.
3. Build the native app.

Apple reads the file through its CDN. A change can take 24 hours to reach the CDN. An installed app checks again approximately once each week.

**Done:** A link to a shared path opens the app on a device of each platform, or the device check is listed as pending.
