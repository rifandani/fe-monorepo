# Module resolution has a single source of truth

A workspace package resolves only through the `exports` map in its `package.json`. The apps declare `@workspace/core` as a `workspace:*` dependency, so each bundler, `tsc` and Node reach the same files by the same route. There are no tsconfig `paths` and no Vite alias for `@workspace/core`.

A second route to the same file hides a broken first route. The evidence: two specifiers reached `my-translations.d.ts` only because the tsconfig alias added the extension. The `exports` map did not resolve one of them, and nothing showed this until the alias was removed. Thus an import inside `packages/core` also uses the package name, so it goes through the same public surface as a consumer.

The exception: the Vitest configs keep their `@workspace/core` aliases (`vitest.core-aliases.ts`, made from the `exports` map). The Stryker copy of the repo needs them ([ADR-0003](./0003-mutation-testing-is-advisory.md)). Build and typecheck resolve through `exports`; the mutation copy resolves by path. Do not remove these aliases to match this ADR. No test fails if you do.

## Other parts of the same decision

- **One Node version, in one file.** `.node-version` is an exact pin, and each workflow reads it. `engines.node` is on the root only, and it is the support policy. The apps ship static files or a device build, and core ships source, so a Node floor on them would be false. Bun does not enforce `engines`.
- **`erasableSyntaxOnly` is on in all tsconfigs.** No code in this repo runs TypeScript on bare Node, so this is a consistency rule, not a crash guard. Source here means the same as in the backend monorepo, where Node strips types. `apps/expo` states it again, because it does not extend our preset.

## Considered Options

- **Subpath imports (`#*`) in place of `@/*`** — deferred, not rejected. It removes the last tsconfig-only alias. It is not known if Metro resolves subpath imports. To decide, change one file in `apps/expo` and run the bundler.
- **Keep `"*": ["./*"]` in the app tsconfigs** — rejected. Only `tsc` used it, so a missing dependency passed typecheck and failed at build.
- **`engines.node` in each workspace** — rejected. See above.
- **A floating `.node-version` (`26`)** — rejected. The pin exists so that CI checks one exact version.
- **An `exports` entry for the `.d.ts` file** — rejected. It gives one file two names, which is the problem that this ADR removes.
