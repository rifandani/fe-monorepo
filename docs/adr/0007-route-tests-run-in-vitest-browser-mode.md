# Route Tests run in Vitest browser mode

The spa end-to-end suite runs in Vitest browser mode with the Playwright provider. Each **Route Test** (see [`apps/spa/GLOSSARY.md`](../../apps/spa/GLOSSARY.md)) mounts the whole app (`<Entry />`, the production `router`, the real browser history) at one URL in a real headless Chromium. Every route, guard, provider and translation is real. Only the network is fake, with `msw/browser`. One exception: `service-worker.e2e.test.tsx` replaces `virtual:pwa-register/react`, because `vite-plugin-pwa` gives a stub that never registers when no dev service worker runs.

The old Playwright suite needed a dev or preview server, an env file and the real third-party API. A failure could come from the network, the server or the test. The new suite needs no server process, no env file, no secret and no external host.

## Decisions

- **A separate config.** Route Tests run from `apps/spa/vitest.e2e.config.ts`. It is not a project of the root `vitest.config.ts`, because `test:unit`, coverage and Stryker load the root config, and none of them may start a browser.
- **No retries.** The suite is hermetic, so a flaky test is a bug, and a retry would hide it.
- **Hermetic env.** `envDir: false` ignores each `.env*` file, and the config sets each env value that the app reads.
- **Network at the boundary.** `e2e/support/network.ts` holds a default set of happy-path handlers. A test replaces one handler with `worker.use(...)`. The `msw/vite` plugin serves the worker script from the test server only, so the worker cannot ship.
- **No app factory.** The tests mount the production `Entry` and `router`. A factory would test a composition that production does not use. The cost is global page state, which `e2e/support/setup.ts` resets after each test.
- **Set the Session through Persistence**, not through raw `localStorage`. A change to how the Session is stored then cannot leave the tests behind.
- **Mount, then load.** `renderRoute` mounts `<Entry />` before it calls `router.load()`. The router waits for the mounted tree to acknowledge each load, so a load before the mount never resolves.
- **The setup file is a guard.** A request with no handler fails the test, and so does a `console.error` that is not on the allow list.
- **The Locale is not fixed.** Text assertions match both languages (for example `/login|masuk/iu`).
- **On a failure,** Vitest saves a screenshot and a Playwright trace in `apps/spa/e2e/.artifacts/`, and CI uploads the folder.

## Route Tests run on each pull request

A browser job on each pull request costs little: an `e2e` run takes 55 to 85 seconds, and it runs in parallel with `ci` (48 to 74 seconds).

- **`e2e.yml` stays a separate workflow.** A manual run of it does not start the `ci.yml` jobs. It runs on each pull request to `main`, on each push to `main`, and on `workflow_dispatch` on any branch.
- **No path filter.** GitHub keeps a required check in the pending state when a path filter skips its workflow.
- **Concurrency.** A new push cancels the old run of the same pull request only. Each push to `main` and each manual run has its own group (the run id), so no run on `main` is cancelled, because the release gate ([ADR-0014](./0014-mobile-releases-start-from-release-tags.md)) needs a result for the release commit.
- **No secret.** A pull request from a fork gets the same run.
- **The failure artifacts are the browser proof** for a coding agent that cannot start a browser locally. Download them from the run (`gh run download <run-id> -n spa-route-test-artifacts`).

### Required checks

A repository ruleset makes the checks required. A coding agent must not change this setting. The maintainer, or the owner of a fork, does it in **Settings → Rules → Rulesets → New branch ruleset**:

1. Target the default branch (`main`).
2. Turn on **Require status checks to pass**, and add these checks: `spa-route-tests` (`e2e`); `zizmor`, `sherif`, `Secret detection`, `fallow`, `lint`, `typerange`, `unit`, `spec`, `dev-spa-build` (`ci`); `Dependency scanning (SCA)`, `SAST (CodeQL)`, `Mobile SAST (rnsec)` (`security`).
3. In **Bypass list**, add the repository admin role. The `/release` skill pushes the release commit directly to `main`, and a required check rejects such a push. The release gate still checks that commit.

Make the checks required only after `spa-route-tests` passed 10 times in sequence on one commit with no retry (`gh workflow run e2e.yml --ref main`).

## Considered Options

- **Route Tests only on push to `main` and on demand** (the earlier decision) — dropped. A broken route went to `main` before a check saw it: `e2e` failed on `main` in 7 sequential runs in December 2026, and v1.3.0 was released in that time (issue #258).
- **The Playwright test runner, also with `page.route` mocks** — rejected. It needs a server process, and it controls the app only from outside, so a test cannot set the Session through Persistence or reset app state. `page.route` is also a second mock style next to MSW.
- **React Testing Library in jsdom or happy-dom** — rejected. A DOM shim has no layout, so visibility assertions cannot be true ([ADR-0001](./0001-unit-tests-are-pure-module-logic.md)).

## Consequences

- `optimizeDeps.entries` lists the app entry, each route and the e2e files. If Vite finds a dependency during a run, it reloads the page, which is the usual flake in browser mode.
- Route Tests do not collect coverage.
