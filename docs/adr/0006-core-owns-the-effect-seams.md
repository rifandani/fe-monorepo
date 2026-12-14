# Core is organised by domain and owns the Effect seams

`packages/core` is organised by domain (`auth`, `cdn`, `http`, `i18n`, `persistence`, `session`), not by kind (`apis`, `services`, `libs`). Folders by kind gave each Effect concept no fixed place, and the auth code was in three folders. Core owns the Session and the stored client state of each app behind `KeyValueStore` layers: one for the Session and one for the preferences ([ADR-0018](./0018-expo-session-is-kept-in-the-keychain.md)). Each app keeps only its platform adapters and its one runtime, in its Composition Root (`src/lib/layers/`). TanStack Query stays the owner of server state. The Domain Folders are in `src/lib/<domain>`.

**Domain Folder**, **Composition Root** and **Toolbox** are defined in [`packages/core/GLOSSARY.md`](../../packages/core/GLOSSARY.md). The Toolbox (`hooks`, `utils`, `constants`, `types`) can use Effect modules (`Array`, `Option`, `DateTime`, `Clock`), so all core code uses one vocabulary and the same lint rules. A Toolbox helper does not become an Effect service: it stays a plain function that apps can call without a runtime.

## What core owns

- **Persistence.** Each app calls `makePersistence({ session, preferences }, …)` one time, with `localStorage` for both (spa), or SecureStore for the Session and MMKV for the preferences (expo). Tests give `KeyValueStore.layerMemory`. Each stored key has a version suffix (`app-user.v1`), and an oxlint rule enforces it. If the schema of a stored value changes, add a new key version and a migration, or use a schema that decodes both shapes. If not, `Atom.kvs` uses its default and drops the stored data with no error.
- **The Session.** `Session` is an Effect service, and `Http` gets it from its Layers. There is one End Session flow. The app gives only its extra step (`onEnd`, which clears the query cache).
- **Query and mutation option factories.** Each takes any `ManagedRuntime` that provides the services it needs.
- **Retries.** One layer owns retries, so the retry load has one budget. TanStack Query retries failed requests. `Http` does not retry, with one exception: after a 401, it refreshes the Session one time and sends the request again one time. Each `new QueryClient(...)` sets the query and mutation `retry` explicitly, and an oxlint rule enforces it. Each mutation option factory declares its Retry Safety, so a not-idempotent mutation does not retry.
- **Offline mutations fail at once.** Each `new QueryClient(...)` sets `mutations.networkMode: "always"`, and an oxlint rule enforces it. With the default mode, TanStack Query pauses an offline mutation in memory only, and a reload loses it with no message. Now the person sees a network error ([ADR-0012](./0012-expected-failures-and-defects.md)) and can try again. Queries stay `offlineFirst`, because a lost query has no effect on the server.

## What each app owns

Only its Composition Root. Env values go through Effect `Config`. At startup, the app validates all env values one time, and the error names every bad variable. `readEnv` is allowed only in the Composition Root, and an oxlint rule enforces it. The type of `AppLayer` in `runtime.ts` names the services that the runtime must provide, so the build fails if one is missing. (Expo once hid `HttpClient` with `Layer.provide`, and `cdnApi` could not run.)

## Considered Options

- **Core atoms at module level, with storage added at startup** — rejected. It needs a type cast, a hidden mutable global and a fixed startup order. The `makePersistence` factory keeps the types correct, and tests can call it.
- **A `QueryClient` service in core, so End Session clears the cache** — rejected. It ties the Session to TanStack Query. The `onEnd` step is a smaller interface.
- **Sync Session helpers beside the Effect service** — rejected. A second write path can skip `onEnd`.
- **Replace TanStack Query with Effect Atom runtimes** — rejected for now. It rewrites each hook and removes the TanStack devtools and cache invalidation. Open this again only for a new reason.
- **One Effect service for each API domain** — rejected. `Http` is already the seam, and MSW fakes the network under it ([ADR-0002](./0002-network-boundary-mocking-with-msw.md)). A service with one adapter is a seam that nobody uses.
- **Keep the Toolbox free of Effect** — dropped. Core then had two vocabularies (native `Date.now()` and `.length` checks in the Toolbox, `Clock` and `Array` in the Domain Folders), and lint rules for time and randomness needed an exemption for the Toolbox.
- **Persist paused mutations** — rejected. The login variables contain the password, and after a reload the app would send a login that the person possibly does not want any more.
