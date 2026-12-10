# Glossary Map

## Contexts

- [engineering](./docs/GLOSSARY.md) — testing and tooling vocabulary for the whole monorepo
- [spa](./apps/spa/GLOSSARY.md) — React SPA
- [expo](./apps/expo/GLOSSARY.md) — Expo / React Native app
- [core](./packages/core/GLOSSARY.md) — shared libraries and cross-app vocabulary

## Relationships

- **spa → core**: spa consumes core Locales (`toLocale` maps `navigator.language`), Message Catalogs and `initI18n`, and keeps its Session and Persistence through core (on `localStorage`)
- **expo → core**: expo consumes the same Locales (`toLocale` maps the device language tag), Message Catalogs and `initI18n`, and keeps its Session and Persistence through core (the Session in the iOS Keychain or Android Keystore, the rest on MMKV; [ADR-0018](./docs/adr/0018-expo-session-is-kept-in-the-keychain.md)); owns its own React Translation Provider
