# The expo Session is kept in the Keychain or Keystore, and the other Persistence stays in MMKV

> Recorded on 2026-12-09, because the expo app kept the Session in MMKV with a fixed encryption key (`"fe-monorepo/expo"`) in the JS bundle. Anyone who unpacks the APK or IPA can read that key, so the encryption was only obfuscation.

Expo keeps the **Session** (the person, the **Access Token** and the refresh token) in `expo-secure-store`, which writes to the iOS Keychain and the Android Keystore. The picked theme, the picked **Locale** and the feature-flag store stay in MMKV, because they are not secrets and SecureStore is slow and small. Thus `makePersistence` takes two `KeyValueStore` layers, `{ session, preferences }`, not one. The spa gives `localStorage` for both, and tests give `KeyValueStore.layerMemory` for both. This replaces the "one `KeyValueStore` seam" part of [ADR-0006](./0006-core-owns-the-effect-seams.md).

## Rules

- **The whole Session is one value.** It stays under its key (`app-user.v1`). We do not keep the person in MMKV and only the tokens in SecureStore, because the two halves can then get out of step.
- **Sync reads and writes.** The SecureStore `KeyValueStore` (`makeSecureKeyValueStore`) uses `getItem` and `setItem`, not the async API. Only `remove` is async. SecureStore cannot list its items, so `keys`, `size` and `clear` work on the known keys only. The Session is then known at the first render, as with MMKV, and a write is read back at once, as `SessionRefresh.tla` requires.
- **`keychainAccessible: AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`.** A Session Refresh can read the Session while the screen is locked. The Session does not go to iCloud Keychain, to a backup or to a new device.
- **No biometric gate.** `requireAuthentication` stays off. With it, every read asks for Face ID or a fingerprint, and a new fingerprint deletes the item, which looks like a random sign-out.
- **A reinstall ends the Session.** On iOS, a Keychain item stays after the app is uninstalled. At start, if the install marker (`app-install.v1`) is not in MMKV, the app writes "no Session" (`null`) to the SecureStore Session key before Persistence loads, then writes the marker (`resetSessionOnNewInstall`). SecureStore has no sync delete, and an async delete could run after a fast login and remove the new Session. `null` is the value that End Session writes, so the result is the same. If the write fails, the marker is not written, and the next start tries again. This is not an **End Session**: no flow runs and no server call is sent.
- **A failed read shows no Session.** If SecureStore cannot read the Session (for example before the first unlock after a reboot, or after Android invalidates the Keystore key), `Atom.kvs` gives `null`. The app writes the failure to `logger.warn` with the label `session.read` and does not delete the item, so a later start can read it. It is not a Defect and the UI shows no error ([ADR-0012](./0012-expected-failures-and-defects.md)): the person sees the login screen.
- **No migration.** On the first start of this version, the install marker is missing, so the same reset also deletes `app-user.v1` from MMKV. A person who had a Session must log in again.

## Considered Options

- **MMKV with a random key that is kept in SecureStore.** Rejected. All reads stay sync, but the tokens are in a file that anyone with root or a device backup can decrypt once they get the key. SecureStore directly is the smaller threat model.
- **One composite `KeyValueStore` in expo that sends the Session key to SecureStore.** Rejected. Core does not change, but the split is hidden from the reader and from tests.
- **Copy the old MMKV Session into SecureStore one time.** Rejected. That code must stay forever, and a new login costs the person little.

## Consequences

- The spa still keeps its Session in `localStorage`, which any XSS can read. That needs its own decision, probably with httpOnly cookies from the server.
- iOS warns when one SecureStore value is larger than about 2 KB. The encoded Session must stay below that size.
- The `expo-secure-store` config plugin is in `app.config.ts` with `faceIDPermission: false` (no biometric gate). Its default Android backup rules keep SecureStore data out of a backup, because a restored item cannot be decrypted with a new Keystore key. This changes the native layer, so the next Mobile Release makes a new Native Build ([ADR-0014](./0014-mobile-releases-start-from-release-tags.md)).
- MMKV keeps its fixed encryption key. It holds no secrets now, and a new key would make the stored theme, Locale and flags unreadable.
