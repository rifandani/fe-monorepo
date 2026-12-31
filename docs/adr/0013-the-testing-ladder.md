# The testing ladder

The repo has many checks, and each ADR tells how one check works. No document told which check must catch which kind of failure, so people wrote Route Tests for bugs that a unit test can catch. This ADR gives the rule as two tables. A lint rule cannot know which failure a test is for.

**Testing Ladder**, **Rung** and **Lowest Rung** are defined in [`docs/GLOSSARY.md`](../GLOSSARY.md).

## The ladder

| #   | Rung                 | Command                                                        | Where it runs                    | PR gate  |
| --- | -------------------- | -------------------------------------------------------------- | -------------------------------- | -------- |
| 1   | Typecheck and oxlint | `bun lint`                                                     | `ci.yml`, each PR                | Yes      |
| 2   | fallow               | `bun run check:all` (boundaries, dead code, duplicates, health) | `ci.yml`, each PR                | Yes      |
| 3   | Example Test         | `bun run test` (`*.unit.test.ts`)                              | `ci.yml` `unit`, each PR         | Yes      |
| 4   | Property Test        | `bun run test` (`test.prop`, `it.effect.prop`)                 | `ci.yml` `unit`, each PR         | Yes      |
| 5   | Model Test (unit)    | `bun run test` (`*.model.unit.test.ts`)                        | `ci.yml` `unit`, each PR         | Yes      |
| 6   | Spec Check           | `bun run check:spec` (`*.tla`, `*.cfg`, `*.broken.cfg`)        | `ci.yml` `spec`, each PR         | Yes      |
| 7   | Route Test           | `bun spa test:e2e` (`*.e2e.test.tsx`)                          | `e2e.yml`, each PR and push to `main` | Yes, when the ruleset requires it ([0007](./0007-route-tests-run-in-vitest-browser-mode.md)) |
| 8   | Stryker              | `bun run test:mutate`                                          | `mutation.yml`, on demand        | Advisory |
| 9   | DAST                 | `ZAP_TARGET=… bun zap:spa`                                     | `dast.yml`, weekly and on demand | No       |

A failure that only Rungs 8 and 9 can catch is found after the merge. The release gate (`bun run check:release`, [ADR-0014](./0014-mobile-releases-start-from-release-tags.md)) stops a release when `ci`, `e2e` or `security` failed on the release commit, or when the latest DAST run failed.

## Decisions

- **Put each check on the Lowest Rung** of its failure kind (table below). A higher Rung is slower, can be flaky, and points to more code when it fails.
- **A higher Rung needs a reason** in the test name or the PR body, for example that the lower Rung cannot see the wiring of real providers.
- **A bug found on a high Rung gets a regression check on its Lowest Rung.** Keep the high check only if it gives a different fact.
- **A mistake that occurs two times, and that the syntax or types can show, becomes an oxlint rule** in `tools/lint/`.
- **Coverage is a floor, not a Rung.** It tells that a line ran, not that a test can catch a failure. Stryker tells that.

## Failure kinds

| Failure kind | Lowest Rung | Why a lower Rung cannot catch it | ADR |
| --- | --- | --- | --- |
| A wrong type, a missing argument, a call to a function that does not exist | 1 Typecheck | — | — |
| A known bad code shape: a fixed sleep, a mutation with no Retry Safety, a form `onSubmit` that does not wait for its mutation, a stored key with no version, `Effect.runPromise` in a test | 1 oxlint (local rule) | — | — |
| A direct `console` call in app or core code, which skips the logger | 1 oxlint (`no-console`) | — | — |
| A decorative or unclear UI shape: a gradient, all caps, a colored side stripe, a separator character in copy, two primary buttons in one view, a filter that is not in the URL | 1 oxlint (`ui` local rules and the `react-doctor` design rules) | — | — |
| A known bad React Native shape: text outside a `Text`, an Expo variable that Expo cannot inline, a removed or old API, a mapped list in a `ScrollView` | 1 oxlint (`react-doctor` rules, `expoRules`) | — | — |
| A Tailwind class or form shape that fails in the browser: a class name built at runtime, `sticky` with no inset, a form submit that reloads the page | 1 oxlint (`react-doctor` rules, `uiRules`) | — | — |
| The Expo hook that starts the `navigate` span uses `useEffect`, so the first requests of a screen are not children of the span | 1 oxlint (`no-restricted-imports`) | — | [0001](./0001-unit-tests-are-pure-module-logic.md) |
| An import across workspaces: an app imports another app, or core imports an app | 1 oxlint (`no-restricted-imports`) | — | — |
| A wrong import in a workspace: a feature imports another feature | 2 fallow boundaries | The types are correct; only the import graph is wrong | — |
| Dead code, an unused dependency, a duplicate function, an import cycle | 2 fallow | The code compiles and runs | — |
| A pure function gives a wrong value for a known input | 3 Example Test | Only a run shows the value | [0001](./0001-unit-tests-are-pure-module-logic.md) |
| A wrong URL, a dropped header, a response that does not parse | 3 Example Test with MSW | Only a run of the real `Http` and Schema shows the request | [0002](./0002-network-boundary-mocking-with-msw.md) |
| A rule fails only for some inputs: an edge value, a round trip, an order of items | 4 Property Test | An Example Test has only the inputs that a person thinks of | [0008](./0008-property-tests-use-fast-check.md) |
| A stateful flow fails only in some orders of events | 5 Model Test (unit) | A Property Test of one function does not send events to a flow | [0009](./0009-session-lifecycle-is-an-xstate-machine.md), [0010](./0010-model-tests-use-xstate-test.md) |
| The code and the Design Spec do not agree | 5 Model Test (unit), Conformance Check | A Spec Check reads only the model | [0017](./0017-spec-checks-use-everystate.md) |
| A design lets a bad state occur in a rare order of events | 6 Spec Check | A Model Test tries random orders; only an exhaustive search covers each order up to the bounds | [0009](./0009-session-lifecycle-is-an-xstate-machine.md), [0017](./0017-spec-checks-use-everystate.md) |
| A route, guard, provider or translation is not connected, or the page shows the wrong thing | 7 Route Test | The unit suite does not mount the app | [0007](./0007-route-tests-run-in-vitest-browser-mode.md) |
| A UI flow fails only in some orders of events | 7 Model Test (Route Test) | The same as the row above | [0010](./0010-model-tests-use-xstate-test.md) |
| A test runs a line but does not see a wrong value on it | 8 Stryker | Coverage tells only that the line ran | [0003](./0003-mutation-testing-is-advisory.md) |
| A missing or wrong security header, a weak CSP, a cookie flag, a hosting redirect | 9 DAST | The hosting configuration sets these, and the test server does not read it | [0005](./0005-dast-scans-the-deployed-spa.md) |
| The built service worker lists a file two times, so it does not start | Precache check (`ci.yml` `dev-spa-build`, `bun run check:precache`) | Only the build makes the precache list, and no Rung reads the build output | — |
| The built service worker does not install or become active in a browser: an error in its code, a Workbox change, or a precached file that the server does not return | Service worker check (`ci.yml` `spa-service-worker`, `bun run check:sw`) | Only a browser runs the install step of the built worker against a real server; the precache check reads only the text of the build, and the Route Test replaces the registration module | — |
| A tag in the wrong order, or a tag that is not valid, in the `<head>` of the SPA | Head check on `index.html` (`ci.yml` `lint`, `bun run check:head`) | oxlint does not read HTML | — |
| The build adds a tag to the `<head>` in the wrong place | Head check on the build (`ci.yml` `dev-spa-build`, `bun run check:head:build`) | Only the build adds the script, stylesheet and manifest tags | — |
| A dead link, a bare ADR number or a script name that does not exist in a doc, a guide that is too long, or a Manual Skill that an agent can start | Docs check (`ci.yml` `lint`, `bun run check:docs`) | oxlint does not read Markdown or YAML | — |
| A Release Tag on a commit where `ci`, `e2e` or `security` failed, or after a failed DAST run | Release gate (`release.yml` `gate`, `bun run check:release`) | A tag push runs no check; only the existing results of the release commit show it | [0014](./0014-mobile-releases-start-from-release-tags.md) |
| A key or a password in a commit | gitleaks (`ci.yml`) | — | — |
| A dependency with a known vulnerability | SCA (`security.yml`) | — | — |
| An unsafe data flow in the source (injection, an open redirect) | CodeQL (`security.yml`) | A test checks only the inputs that it sends | — |
| An insecure React Native or Expo pattern | rnsec (`security.yml`, `bun run audit:rnsec`) | A test does not read the app config or the native settings | — |

## Considered Options

- **A test pyramid (unit, integration, end-to-end)** — rejected. It puts Property Tests, Model Tests and MSW tests in one layer, and has no place for lint, fallow, Stryker or DAST.
- **One Rung for each tool** — rejected. Example Tests, Property Tests and unit Model Tests run in one Vitest job, but each catches a different failure kind.

## Consequences

- **A full check runs one time for the same files.** `bun lint`, `bun typerange`, `bun run test` and `bun run test:unit` go through `scripts/checks/run-once.ts`. It makes a key from the content of all files outside `repos/`, the command and the install. When the key did not change, it prints the saved output and gives the saved exit code. Thus a second local test run does not try new random seeds. `FRESH=1` runs the check again. CI never uses a saved result.
- A new check type gets a row in each table, in the same change as its ADR.
