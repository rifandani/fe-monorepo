# Model Tests

A **Model Test** runs a small expected-state machine (the **Model**) and the real code side by side with the same events, and compares them after each step. [`docs/GLOSSARY.md`](../GLOSSARY.md) defines the vocabulary (Model, SUT Adapter, Projection). [ADR-0010](../adr/0010-model-tests-use-xstate-test.md) gives the decisions, and the vendored source in `repos/xstate/packages/xstate-test` (README and `test/`) defines the API.

Examples: `packages/core/src/lib/session/session.model.unit.test.ts` (one Session, and two tabs on one store) and `apps/spa/e2e/session.model.e2e.test.tsx`.

## When to write one

Write one when the result depends on event order: a statechart ([ADR-0009](../adr/0009-session-lifecycle-is-an-xstate-machine.md)), a request in flight, a page reachable in several ways. For a pure function, use a Property Test ([ADR-0008](../adr/0008-property-tests-use-fast-check.md)).

## The two flavors

| | Unit suite | Route Tests |
|---|---|---|
| File | `*.model.unit.test.ts` | `*.model.e2e.test.tsx` |
| Runner | `propertyTest()` | `testPaths()` with `pathGenerator: "edges"` |
| Events | fast-check arbitraries for payloads | payload-free, literal targets |
| Oracle | `projectModel(snapshot)` equals `read()` | `states` keyed by leaf value |

## How to write one

1. **Name events from the outside.** Use what a person or a server does (`LOGIN`, `REQUEST_REJECTED`, `REFRESH_RESPONDS`), not internal events (`xstate.done.actor`). A server answer is its own event, so the order of answers and requests is an input.
2. **Keep the Model in the test file.** Use `createMachine` with `types<…>()`, in `pure` mode, with no invokes or delays. Never import the machine under test as the Model. In the unit suite, keep expected values in context and use transition functions. In Route Tests, use payload-free events and literal targets so the graph stays static and finite.
3. **Write the SUT Adapter.** `create()` builds a fresh system per run (new Persistence, layers, stubs); `send(event)` performs the event; `dispose()` releases everything. Hold a pending server answer in a `Deferred` (unit) or in `Promise.withResolvers()` inside an MSW handler (Route), and complete it when the Model sends the answer event. Start an overlapping request in a new fiber (`runtime.runFork`) and do not wait for it. In Route Tests, also finish requests MSW still holds and call `resetApp()` from `e2e/support/`.
4. **Choose the oracle.**
   - Unit: `sut.projectModel(snapshot)` and `session.read()` must give the same Projection; `session.settle()` waits for two macrotask turns in a row with the same Projection.
   - Route: assert `states` by leaf value (`"signedIn.refreshing"`) with `expect.element` and `expect.poll`; no fixed wait.
   - If two transitions reach the same state but must leave different data, add `check()` to the SUT session.
5. **Choose the generator.** `propertyTest()` sends only events in `events`: use an arbitrary for the payload, `when` to offer an event in some states, and `resolve` for a payload that depends on Model state (for example, the current token). `testPaths()` offers every payload-free event the Model handles.
6. **Run in a plain `test`, then check coverage:**

   ```ts
   const { coverage } = await propertyTest(model, { events, sut });
   assertTestCoverage(coverage, { transitions: 1, stateNodes: 1 });
   ```

   In Route Tests, call `testPaths(model, { pathGenerator: "edges", sut, states })`.
7. **If the flow has a Design Spec, add a Conformance Check.** Keep one state-only observation for each event and call `conform()` of everystate in `dispose()`. See [ADR-0017](../adr/0017-spec-checks-use-everystate.md) and [Spec Checks](./spec-checks.md#read-a-conform-mismatch) for how to read a conform mismatch.
8. **Check that the test can fail.** Break one rule at a time (wrong target, missing guard, removed UI element), run the test, confirm the short counterexample, then restore the code.

## Rules

- Do not use `withModelTests` / `it.model`: they do not return coverage. Do not set `failures`; do not commit `.xstate-test/`.
- Unit: do not set `seed` or `numRuns` — [ADR-0008](../adr/0008-property-tests-use-fast-check.md) sets them globally and `FC_SEED` replays a failure.
- Unit: if random runs do not always take a rare transition, the coverage gate is flaky. Do not lower the gate. Add a fixed path to `frontiers` that takes the transition, with one run, and keep an empty path for the random runs. Prefix events count for coverage. Example: `refreshAnsweredInTabA` in the "Session across tabs" test. With 20 runs, `REFRESH_RESPONDS` (1 weight of 17, and applicable only while a tab holds the lock) was not taken in about 1 run of 16.
- Unit: the same rule holds for a branch of the code that only a rare order of events runs, because `coverage.thresholds` is per file. Find the branch in the CI log (`Uncovered Line #s`), replay it with a seed that misses it, and add a fixed path that runs it. Example: `refreshAfterSignOutInTabB` and `refreshAfterLoginInTabB` run the stored-Session checks of `session-machine.ts` (lines "ended in another tab" and "the store holds another token"). Without them, `FC_SEED=22` and `FC_SEED=10` failed the branch threshold, as `main` did on 2026-12-09 and 2026-12-10 (issue #258).
- Do not use `vi.fn()` / `vi.spyOn()` stubs in the Adapter: use a real service with a stub layer or an MSW handler.
- A unit Adapter needs a runtime per run: `ManagedRuntime.make(...)` with the `oxlint-disable-next-line effect-tests/no-manual-effect-runtime-in-tests` reason from the core example; dispose it in `dispose()`.
