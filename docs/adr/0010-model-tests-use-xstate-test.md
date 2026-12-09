# Model Tests use @xstate/test

A flow whose next step depends on the current step ([ADR-0009](./0009-session-lifecycle-is-an-xstate-machine.md)) has bugs that occur only in some orders of events, for example a login while a refresh runs. Example Tests find only the orders that a person thinks of. A **Model Test** states the expected behavior one time, as a small XState machine. `@xstate/test` then sends many orders of events to the Model and to the real code, and compares them after each step. We use it for the Session lifecycle, in the unit suite and in the Route Tests. The how-to is [`docs/test/model-tests.md`](../test/model-tests.md).

**Model Test**, **Model**, **SUT Adapter** and **Projection** are defined in [`docs/GLOSSARY.md`](../GLOSSARY.md).

## Decisions

- **The Model is a separate spec**, not the Session Machine. A test of the machine against itself cannot find a bug in the machine.
- **Model events are the person and the server.** A stub holds each refresh until the Model sends its response. Thus the order of responses, rejections, logins and sign-outs is an input that fast-check chooses and shrinks.
- **Unit suite: `propertyTest()`.** Random sequences find order bugs better than shortest paths. It runs on `fc.check`, so the seed policy, run budget and Replay Line of [ADR-0008](./0008-property-tests-use-fast-check.md) apply with no change.
- **Route Tests: `testPaths()` with `pathGenerator: "edges"`.** Each browser run mounts the app, so the number of runs must be fixed and small. `edges` takes each transition. `shortest` did not: its 2 runs missed 4 of 7 transitions.
- **Coverage gate.** Each Model Test calls `assertTestCoverage` with `transitions: 1, stateNodes: 1`. A Model transition that no run takes fails the test. Thus the tests use a plain `test`, not `it.model`, because `it.model` does not return the coverage.
- **The Model and the SUT Adapter stay in the test file.** Coverage, Stryker and fallow see no new production file.
- **Settle, do not wait.** The unit adapter waits until two macrotask turns show the same Projection. The Route Test adapter uses `expect.element` and `expect.poll`. A fixed wait is flaky.
- **No saved fixtures.** A failure replays with the Replay Line.

## Two tabs

A second Model Test, "Session across tabs", runs two `Session` services on one shared memory store and one memory Session Lock. Its events name a tab, and it adds `RELOAD`. Both tabs start with one stored Session, so a run can reach two refreshes at the same time. Each run also has a Conformance Check against the Design Spec ([ADR-0017](./0017-spec-checks-use-everystate.md)).

## Considered Options

- **The Session Machine as its own Model** — rejected. The test would agree with itself.
- **Only invariants on the real machine** — rejected as the main oracle. They state general rules, not the expected Session after each step.
- **`@xstate/test/playwright`** — rejected. It needs a Playwright `Page`, and a Route Test runs inside the browser ([ADR-0007](./0007-route-tests-run-in-vitest-browser-mode.md)).
- **Saved `.xstate-test/` fixtures** — rejected. A second failure format, keyed by a test name that changes.
