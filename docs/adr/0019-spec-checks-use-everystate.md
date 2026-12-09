# Spec Checks use everystate

> Recorded on 2026-12-09, because no check covered every order of events in the cross-tab Session Refresh. Builds on [ADR-0010](./0010-session-lifecycle-is-an-xstate-machine.md) (the Session Machine, "Cross-tab"), [ADR-0011](./0011-model-tests-use-xstate-test.md) (Model Tests) and [ADR-0015](./0015-the-testing-ladder.md) (the Testing Ladder, which gets Rung 6). Revises none of them.

The Model Test "Session across tabs" (ADR-0011) sends random orders of events to the real code. It finds a bad order only if fast-check makes it. A model checker makes every order of events up to fixed bounds. For a design with two tabs, one store and one lock, the bad orders are rare, and a random search can miss them. Thus we add one more Rung: a small TLA+ model of the design, which `everystate` checks on each pull request.

A Spec Check verifies the design, not the code. A pass tells that the model keeps its promises at the stated bounds. It does not tell that the code is the same as the model. The Model Test stays: it checks the real code.

## Vocabulary

These terms are only for this ADR and `docs/test/spec-checks.md`. They are not in a `GLOSSARY.md`.

**Design Spec**: The TLA+ `.tla` and `.cfg` pair that describes a design. _Avoid_: model, TLA model

**Spec Check**: One everystate run on a Design Spec, at stated bounds. _Avoid_: model check

**Conformance Check**: A `conform()` call of everystate that checks a trace of one run of the real code against a Design Spec. _Avoid_: trace validation

**Broken Config**: A `.cfg` that turns off one guard of a Design Spec, on which the Spec Check must fail. _Avoid_: mutant, negative spec

## Decisions

- **The Design Spec is beside the code.** `packages/core/src/lib/session/SessionRefresh.tla` and `SessionRefresh.cfg` are next to `session-machine.ts`. Each action has a comment that names the function that it stands for.
- **Each Design Spec has Broken Configs.** A Broken Config is `<Name>.<mutation>.broken.cfg`. It sets a constant that turns off one guard. Its `\* expect: <property>` line names the property that must fail: an invariant name, or `liveness` or `deadlock` (everystate names no property for these). A check that never failed proves nothing.
- **One runner for all Design Specs.** `bun run check:spec` (`scripts/spec/check-spec.ts`) finds each `*.tla` that git knows (it skips hidden folders, `repos/` and `node_modules/`). It runs `<Name>.cfg` and expects `"status":"ok"`. It runs each `<Name>.*.broken.cfg` and expects a violation of the property that the config names. It exits 1 in these cases: any other result, a `.tla` with no `.cfg`, and a Broken Config with no `.tla`. A new Design Spec needs no change to the runner.
- **It is a PR gate.** The `spec` job in `ci.yml` runs `bun run check:spec` on each pull request. Budget: less than 60 s for the whole run. If a Design Spec goes over the budget, make its bounds smaller and write the new bounds here. Do not make the check advisory.

## The Session Refresh Design Spec

### Steps

The steps come from the events of the Model Test "Session across tabs". Each Model event is at most 4 spec steps (`hidden: 3`), so that the Conformance Check can match a run to the spec.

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

> Added on 2026-12-09 (issue #244). Changed on 2026-12-09 (issue #243): the check now runs inside the Model Test, with the `conform()` function of everystate (WASM). Before this change, a `check:conform` script ran the everystate CLI on trace files.

A Spec Check tells that the model keeps its promises. A **Conformance Check** tells that the real code takes only steps that the model allows. Thus it checks a part of what a Spec Check does not check.

- **In the Model Test.** Each run of the Model Test "Session across tabs" (`session.model.unit.test.ts`) keeps a trace in memory. When the run ends without a failure, `dispose()` of the SUT Adapter calls `conform()` on the trace. A result other than `conforms` stops the run with an error. Then fast-check shrinks the run, and the test prints the shortest counterexample and its Replay Line. The test file loads the WASM module, and reads `SessionRefresh.tla` and `SessionRefresh.conform.cfg`, one time.
- **One observation for each Model event.** After each event, the SUT Adapter waits until the SUT settles. Then it adds one observation. The observation has state only and no action name. It sets `store`, `view` and `phase` from `read()` of the SUT Adapter, and `nextToken`:
  - `store`: the Access Token in the shared store;
  - `view`: the Access Token in the `sessionAtom` of each tab;
  - `phase`: `idle` (the tab does not refresh), `requesting` (the tab refreshes and its refresh request is in the `pending` map) or `waiting` (the tab refreshes and has no pending request, so it waits for the Session Lock). `ending` never shows after the SUT settles, so it is always a hidden step. If a tab is `starting` or `ending` after the SUT settles, the SUT Adapter stops the run with an error;
  - `nextToken`: the number of Access Token generations that the trace saw, plus 1. Issue #243 asked for `store`, `view` and `phase` only. But without `nextToken`, hidden `Login` and `SignOut` steps can use up generations while the store is `null`, so `nextToken` can have many values. Then the spec states that agree with the trace grow at each observation. In one run of 9 observations (`FC_SEED=5`), the check stopped with `limit` (more than 100 000 spec states) after 0.9 s. With `nextToken`, the same trace conforms in 31 ms with 2 spec states. The code knows `nextToken`: a new generation is written to the store at once, so the trace sees each generation in the observation of its event.

  The spec finds the other variables (`rejected`, `holder`, `requests`, `overwritten`).
- **`hidden: 3` and `stutter: true`.** One Model event is at most 4 steps of the spec, and the observation shows the state after the last one. Thus up to 3 steps are hidden (`MAX_HIDDEN_STEPS_PER_MODEL_EVENT`). The longest event is `REFRESH_RESPONDS` with a refusal while the other tab waits: `RefreshResponds` and `End` in the tab that holds the lock (it writes `null`), then `Acquire` (the waiting tab reads `null` and goes to `ending`) and `End` in the waiting tab. A `REQUEST_REJECTED` when no tab holds the lock is `RequestRejected` and `Acquire` (and `End` if the store is `null`). `stutter: true` lets an observation repeat the last state: a stale `REQUEST_REJECTED`, or a `RELOAD` that reads the Session that the tab already shows, changes no spec variable.
- **Access Token generations.** Each Access Token gets the next generation number (1, 2, …) the first time the trace sees it. The start Session is 1, and `null` is 0. In the spec, each login and each successful refresh gives a new generation. The code tells Sessions apart by the Access Token. Thus two equal tokens are one generation for the code but two for the spec. To prevent this, the `LOGIN` and `REFRESH_RESPONDS` generators of the two-tab Model Test make the Access Token from a counter in the Model context (`issued`): `access-1`, `access-2`, …. A token is thus unique in the run, also when fast-check shrinks the run. The one-tab Model Test still sends equal Access Tokens.
- **The conformance config.** `SessionRefresh.conform.cfg` is `SessionRefresh.cfg` with `MaxTokens = 50` and with no temporal property (a run is finite). The invariants stay. If a run makes more than 50 generations, the trace writer stops the run with an error that tells you to make `MaxTokens` larger, not a false mismatch. `bun run check:spec` runs only `<Name>.cfg` and `*.broken.cfg`, so it does not run this file.
- **The Example Test.** The same file has an Example Test that gives a hand-written bad trace to the same helper (`conformSessionRefresh`): both tabs send a refresh for token 1. The result must be `mismatch`. A check that never fails proves nothing.
- **Cost.** At 100 runs the test takes 1.1 to 1.7 s with the check on a developer laptop, and about 0.25 s without it (measured on 2026-12-09 with `FC_SEED` 1 to 30). Each `conform()` call parses the spec again (about 6 ms). On the CI runner, under the load of the full suite, 100 runs went past the 5 s Vitest timeout. Thus the test uses `ioPropertyParameters()` (ADR-0009), which gives 20 runs: 0.29 to 0.37 s on a laptop. The helper reads the global `numRuns` first, so `FC_NUM_RUNS` and the Stryker budget still win. At `FC_NUM_RUNS=1000` the test takes about 12 s and passes. Do not make the test timeout longer (the `no-flake-masking` lint rule forbids it), and do not make the check advisory.

A pass covers the runs that fast-check made, on the variables that the observation sets. It is a test, not a proof.

## Considered Options

- **TLC or Apalache, not everystate** — rejected. TLC needs Java on each developer machine and in CI; Apalache needs Java and an SMT solver. everystate is one npm package (pinned in the root `devDependencies`), has TLC's input, output and exit codes, and gives a JSON result that the runner reads. If we need TLAPS proofs or a model that is too large for everystate, we can run TLC on the same files.
- **Design Specs in `docs/`, not beside the code** — rejected. A person who changes `session-machine.ts` must see the Design Spec in the same folder, and see that the action comments name the functions they change.
- **A Conformance Check now** — first deferred. Issue #244 added it as a script, and issue #243 moved it into the Model Test ("The Conformance Check" above).
- **Trace files, a `CONFORM_TRACE_DIR` flag, a `check:conform` script and a CI step (issue #244)** — replaced by issue #243. The script ran only in the `spec` job, so a developer run did not check conformance. A failing trace was not shrunk and had no Replay Line. The script, its unit test and the Broken Trace were more code to keep.
- **Action names in the trace (one line for each spec step)** — rejected by issue #243. The SUT Adapter had to choose the steps of each event (for example, that a tab that leaves `waiting` did `Acquire`). That copies a part of the spec into the test, and it can hide a step on which the code and the spec do not agree. With state only, everystate finds the steps. The check is a little weaker: it accepts any path of at most 4 spec steps to the observed state.
- **Probes in production code to log each spec step** — rejected. ADR-0011 keeps the Model and the SUT Adapter in the test file, so that coverage, Stryker and fallow see no new production file.
- **Rung 5.5, not a renumbering** — rejected. A fractional number is hard to read and to sort. ADR-0015 renumbers Route Test to 7, Stryker to 8 and DAST to 9.

## Consequences

- A change to the `refresh` actor, `withStoredSession`, `refreshUnderLock`, `applyRefreshResult` or `SessionLock.withLock` needs a look at `SessionRefresh.tla`. The Design Spec was last compared with the code at commit `e36ba0d08d` (`main` before this change).
- `bun run check:spec` runs the Spec Checks on the developer machine, and `bun run test` runs the Conformance Check. `docs/test/spec-checks.md` tells how to read a counterexample, a conform mismatch, and how to add a Broken Config.
- The runner has a unit test (`scripts/spec/check-spec-core.unit.test.ts`) in the `scripts` Vitest project.
- A change to the variable names `store`, `view`, `phase` or `nextToken` of `SessionRefresh.tla` needs the same change in the SUT Adapter of `session.model.unit.test.ts`. A change that makes one Model event more than 4 spec steps needs a larger `hidden`. A change to the steps that the code takes fails the Conformance Check until the Design Spec or the code is correct again.
- Stryker and fallow do not read `.tla` or `.cfg` files.
