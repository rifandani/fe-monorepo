# Spec Checks use everystate

> Recorded on 2026-12-09, because no check covered every order of events in the cross-tab Session Refresh. Builds on [ADR-0010](./0010-session-lifecycle-is-an-xstate-machine.md) (the Session Machine, "Cross-tab"), [ADR-0011](./0011-model-tests-use-xstate-test.md) (Model Tests) and [ADR-0015](./0015-the-testing-ladder.md) (the Testing Ladder, which gets Rung 6). Revises none of them.

The Model Test "Session across tabs" (ADR-0011) sends random orders of events to the real code. It finds a bad order only if fast-check makes it. A model checker makes every order of events up to fixed bounds. For a design with two tabs, one store and one lock, the bad orders are rare, and a random search can miss them. Thus we add one more Rung: a small TLA+ model of the design, which `everystate` checks on each pull request.

A Spec Check verifies the design, not the code. A pass tells that the model keeps its promises at the stated bounds. It does not tell that the code is the same as the model. The Model Test stays: it checks the real code.

## Vocabulary

These terms are only for this ADR and `docs/test/spec-checks.md`. They are not in a `GLOSSARY.md`.

**Design Spec**: The TLA+ `.tla` and `.cfg` pair that describes a design. _Avoid_: model, TLA model

**Spec Check**: One everystate run on a Design Spec, at stated bounds. _Avoid_: model check

**Conformance Check**: An `everystate conform` run that checks a recorded trace of the real code against a Design Spec. _Avoid_: trace validation

**Broken Config**: A `.cfg` that turns off one guard of a Design Spec, on which the Spec Check must fail. _Avoid_: mutant, negative spec

**Broken Trace**: A checked-in `.jsonl` trace with a step that the Design Spec does not allow, on which the Conformance Check must fail. _Avoid_: bad trace, negative trace

## Decisions

- **The Design Spec is beside the code.** `packages/core/src/lib/session/SessionRefresh.tla` and `SessionRefresh.cfg` are next to `session-machine.ts`. Each action has a comment that names the function that it stands for.
- **Each Design Spec has Broken Configs.** A Broken Config is `<Name>.<mutation>.broken.cfg`. It sets a constant that turns off one guard. Its `\* expect: <property>` line names the property that must fail: an invariant name, or `liveness` or `deadlock` (everystate names no property for these). A check that never failed proves nothing.
- **One runner for all Design Specs.** `bun run check:spec` (`scripts/spec/check-spec.ts`) finds each `*.tla` that git knows (it skips hidden folders, `repos/` and `node_modules/`). It runs `<Name>.cfg` and expects `"status":"ok"`. It runs each `<Name>.*.broken.cfg` and expects a violation of the property that the config names. It exits 1 in these cases: any other result, a `.tla` with no `.cfg`, and a Broken Config with no `.tla`. A new Design Spec needs no change to the runner.
- **It is a PR gate.** The `spec` job in `ci.yml` runs `bun run check:spec` on each pull request. Budget: less than 60 s for the whole run. If a Design Spec goes over the budget, make its bounds smaller and write the new bounds here. Do not make the check advisory.

## The Session Refresh Design Spec

### Steps

The steps are the events of the Model Test "Session across tabs", so that the Conformance Check can map them one to one.

| Action | Stands for |
| --- | --- |
| `Login(t)` | `LOGIN`: `START` and the `start` actor write a new Session |
| `SignOut(t)` | `SIGN_OUT`: `END`, `ending` and the `end` actor write `null` |
| `Reload(t)` | `RELOAD`: a new page reads the store into a new `sessionAtom` |
| `RequestRejected(t)` | `REQUEST_REJECTED`: `ACCESS_REJECTED` in `idle`, and the `holdsToken` check of the `refresh` actor |
| `Acquire(t)` | `lock.withLock` grants the lock; `refreshUnderLock` reads the store (`withStoredSession`) and sends the request |
| `RefreshResponds(t, o)` | `REFRESH_RESPONDS` with `o` in `tokens`, `Rejected`, `Failed`; the second `withStoredSession` and `applyRefreshResult` |
| `End(t)` | `ending` after a refusal or `endedInAnotherTab` |

The constants `Lock` and `ReadAfterRequest` are `TRUE` in `SessionRefresh.cfg`. The Broken Configs set one of them to `FALSE`.

### Properties

1. **`OneRequestPerToken`** (invariant): at most one refresh request for each stale Access Token. A request that got `Failed` does not count: the server did not use the refresh token, and the Session stays, so a later retry is correct.
2. **`NoWriteOverOtherSession`** (invariant): a refresh response never writes over a Session that ended (`null`) or that changed in another tab.
3. **`RefreshEnds`** (liveness): when the server responds, each refreshing tab returns to `idle`. The fairness: the server answers each request, the `end` actor runs, and the lock is fair (strong fairness on `Acquire`, as Web Locks grants the lock in order). People get no fairness.

### Bounds

| Bound | Value | Where |
| --- | --- | --- |
| Tabs | 2 (`{a, b}`) | `Tabs` in the `.cfg` |
| Access Token generations (logins plus successful refreshes) | 3, starting from a logged-in Session | `MaxTokens` in the `.cfg` |
| Requests in flight for each tab | 1 | the structure: one Session Machine for each tab |

At these bounds the Spec Check finds 539 distinct states, at depth 12, in less than 1 s.

### Broken Configs

| Config | Guard turned off | Must fail on |
| --- | --- | --- |
| `SessionRefresh.no-lock.broken.cfg` | `Lock = FALSE`: the refresh runs without the Session Lock | `OneRequestPerToken` (two tabs send a request for token 1) |
| `SessionRefresh.no-read-after-request.broken.cfg` | `ReadAfterRequest = FALSE`: no store read after the request | `NoWriteOverOtherSession` (a login in tab b during the request, then tab a writes its new tokens over it) |

### What the spec leaves out

- The network, the internals of Web Locks, and timeouts.
- **A reload while the tab refreshes.** As in the Model Test, `Reload` needs an `idle` tab. If a tab reloads while its request is in flight, the new page has the old Access Token and can send a second request with the same refresh token. With `Reload` allowed in each phase, `OneRequestPerToken` fails at depth 5 (`RequestRejected(a)`, `Acquire(a)`, `Reload(a)`, `RequestRejected(a)`, `Acquire(a)`). This is a known limit of the design, not of the spec.
- **The store read after the request and the write are one step.** ADR-0010 ("Known limits") says that they run in one task. If another tab can write between them, `NoWriteOverOtherSession` is not checked for that window.
- **A login in another tab while a tab is in `ending`.** `End` then writes `null` over the new Session. This is the second known limit of ADR-0010. No property checks it, because property 2 is only about refresh responses.
- **The steps of `LOGIN` and `SIGN_OUT` are one step each.** The event, the actor start and its write of the store are one action. The spec does not let another tab act between them.
- A rejected request with a token that the tab does not hold: the `refresh` actor returns at once, so it changes no state.
- The Session values other than the Access Token generation, and the `onEnd` calls.

## The Conformance Check

> Added on 2026-12-09 (issue #244).

A Spec Check tells that the model keeps its promises. A **Conformance Check** tells that the real code takes only steps that the model allows. Thus it checks a part of what a Spec Check does not check.

- **Traces.** The Model Test "Session across tabs" (`session.model.unit.test.ts`) writes one trace for each run when `CONFORM_TRACE_DIR` is set. The file is `$CONFORM_TRACE_DIR/SessionRefresh/run-<pid>-<n>.jsonl`. When `CONFORM_TRACE_DIR` is not set (the `unit` job, a developer run), the test writes no trace.
- **One line for each step of the Design Spec.** The SUT Adapter reads the code after each event settles, and writes the steps of `SessionRefresh.tla` that the event caused: `Login`, `SignOut`, `Reload`, `RequestRejected`, `Acquire`, `RefreshResponds` and `End`, with `params` (the tab, and for `RefreshResponds` the outcome `tokens`, `Rejected` or `Failed`). The last line of each event has `state`:
  - `store`: the Access Token in the shared store;
  - `view`: the Access Token in the `sessionAtom` of each tab;
  - `phase`: `idle` (the tab does not refresh), `requesting` (its refresh request is in flight) or `waiting` (it refreshes and has no request in flight, so it waits for the lock).
- **Access Token generations.** The recorder gives each Access Token a number in the order that it first sees it (the first Session is 1), and `null` is 0. In the Design Spec, each login and each successful refresh gives a new generation. The code tells Sessions apart by the Access Token. Thus two equal tokens are one generation for the code but two for the spec. To prevent this, the two-tab Model Test gives each login and each successful refresh a unique Access Token (`fc.noBias(fc.uuid())`). This applies to each run, also when the test writes no trace. The two-tab Model Test thus does not send two equal Access Tokens. The one-tab Model Test still sends them.
- **Which steps.** The recorder takes the action from the event, and the steps inside one event from what the code shows: a stale or busy `REQUEST_REJECTED` gives no step (the spec does not model it); a tab that leaves `waiting` gives `Acquire`; an `onEnd` call that is not a sign-out gives `End`. If the code takes a different step, the state on the next line is not the state that the spec gives. Then the check fails. If an event gives no step but the code state changes, the recorder stops the Model Test with an error.
- **The conformance config.** `SessionRefresh.conform.cfg` is `SessionRefresh.cfg` with `MaxTokens = 64`, so that the bound never blocks a `Login` or a refresh in a recorded run, and with no temporal property (a recorded run is finite). The invariants stay: a recorded run that breaks one fails with exit 12.
- **Broken Traces.** Each Design Spec with a conformance config has at least one `<Name>.<mutation>.broken.jsonl`. `SessionRefresh.second-acquire.broken.jsonl` has a second `Acquire` for token 1 while the other tab holds the Session Lock. It must fail with exit 20.
- **The runner.** `bun run check:conform` (`scripts/spec/check-conform.ts`) runs every `*.model.unit.test.ts` with `CONFORM_TRACE_DIR` set and `FC_NUM_RUNS=500` (an `FC_NUM_RUNS` that is set wins), then `everystate conform` on each recorded trace (expects exit 0) and each Broken Trace (expects exit 20). A trace goes to the `<Name>.conform.cfg` of its folder name. It exits 1 in these cases: the Model Tests fail, a check fails, a conformance config gets no trace, a trace or a Broken Trace has no conformance config, or a conformance config has no `.tla`. On a failure it keeps the traces and prints their folder. The runner core has a unit test (`scripts/spec/check-conform-core.unit.test.ts`).
- **Where it runs.** In the `spec` job of `ci.yml`, after `bun run check:spec`. At 500 runs it takes about 30 s. With 100 runs only a few traces reach `RefreshResponds`; with 500 each outcome and the `Acquire` of a waiting tab after a response occur.

A pass covers the recorded runs, on the variables that the recorder writes. It is a test, not a proof.

## Considered Options

- **TLC or Apalache, not everystate** — rejected. TLC needs Java on each developer machine and in CI; Apalache needs Java and an SMT solver. everystate is one npm package (pinned in the root `devDependencies`), has TLC's input, output and exit codes, and gives a JSON result that the runner reads. If we need TLAPS proofs or a model that is too large for everystate, we can run TLC on the same files.
- **Design Specs in `docs/`, not beside the code** — rejected. A person who changes `session-machine.ts` must see the Design Spec in the same folder, and see that the action comments name the functions they change.
- **A Conformance Check later** — first deferred, then added (issue #244, "The Conformance Check" above).
- **The Conformance Check in the `unit` job** — rejected. The `unit` job runs Vitest only and must not need everystate. The `spec` job already has everystate, and its budget has room for the recording.
- **The trace recorder in `src/`** — rejected. ADR-0011 keeps the Model and the SUT Adapter in the test file, so that coverage, Stryker and fallow see no new production file. The recorder is part of the SUT Adapter.
- **A step with no state for each Model Test event** — rejected. The state after each event is what makes a wrong step visible. Only the steps inside one event (for example `RequestRejected` before `Acquire`) have no state, because the code shows no settled state between them.
- **Rung 5.5, not a renumbering** — rejected. A fractional number is hard to read and to sort. ADR-0015 renumbers Route Test to 7, Stryker to 8 and DAST to 9.

## Consequences

- A change to the `refresh` actor, `withStoredSession`, `refreshUnderLock`, `applyRefreshResult` or `SessionLock.withLock` needs a look at `SessionRefresh.tla`. The Design Spec was last compared with the code at commit `e36ba0d08d` (`main` before this change).
- `bun run check:spec` runs the Spec Checks on the developer machine, and `bun run check:conform` runs the Conformance Check. `docs/test/spec-checks.md` tells how to read a counterexample and how to add a Broken Config.
- The runners have unit tests (`scripts/spec/check-spec-core.unit.test.ts`, `scripts/spec/check-conform-core.unit.test.ts`) in the `scripts` Vitest project.
- A change to a step name or a variable name of `SessionRefresh.tla` needs the same change in the recorder of `session.model.unit.test.ts` and in the Broken Trace. A change to the steps that the code takes for an event fails the Conformance Check until the Design Spec or the code is correct again.
- Stryker and fallow do not read `.tla`, `.cfg` or `.jsonl` files.
