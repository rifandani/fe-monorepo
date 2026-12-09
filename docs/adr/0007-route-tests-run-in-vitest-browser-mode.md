# Route Tests run in Vitest browser mode

The spa end-to-end suite runs in Vitest browser mode with the Playwright provider. Each **Route Test** (see [`apps/spa/GLOSSARY.md`](../../apps/spa/GLOSSARY.md)) mounts the whole app (`<Entry />`, the production `router`, the real browser history) at one URL in a real headless Chromium. Every route, guard, provider and translation is real. Only the network is fake, with `msw/browser`.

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

## Route Tests do not run on pull requests

`e2e.yml` runs on `workflow_dispatch` and on push to `main`. It gates nothing. Reasons: a browser job adds minutes to each pull request, a manual run of `ci.yml` would start all the other jobs too, and the run on `main` still gives a signal for the merged state. The suite is now hermetic, so this decision is easier to reverse. That is a separate decision.

## Considered Options

- **The Playwright test runner, also with `page.route` mocks** — rejected. It needs a server process, and it controls the app only from outside, so a test cannot set the Session through Persistence or reset app state. `page.route` is also a second mock style next to MSW.
- **React Testing Library in jsdom or happy-dom** — rejected. A DOM shim has no layout, so visibility assertions cannot be true ([ADR-0001](./0001-unit-tests-are-pure-module-logic.md)).

## Consequences

- `optimizeDeps.entries` lists the app entry, each route and the e2e files. If Vite finds a dependency during a run, it reloads the page, which is the usual flake in browser mode.
- Route Tests do not collect coverage.
