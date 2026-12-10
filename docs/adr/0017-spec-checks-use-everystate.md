# Spec Checks use everystate

The Model Test "Session across tabs" ([ADR-0010](./0010-model-tests-use-xstate-test.md)) sends random orders of events to the real code. In a design with two tabs, one store and one lock, the bad orders are rare, and a random search can miss them. A model checker tries every order up to fixed bounds. Thus we add a Rung ([ADR-0013](./0013-the-testing-ladder.md), Rung 6): a small TLA+ model of the design, which `everystate` checks on each pull request.

A Spec Check verifies the design, not the code. The Conformance Check (below) connects the two. The how-to is [`docs/test/spec-checks.md`](../test/spec-checks.md).

**Design Spec**, **Spec Check**, **Conformance Check** and **Broken Config** are defined in [`docs/GLOSSARY.md`](../GLOSSARY.md).

## Decisions

- **The Design Spec is next to the code** (`packages/core/src/lib/session/SessionRefresh.tla` and `.cfg`). A person who changes `session-machine.ts` sees it. Each action has a comment that names the function it stands for.
- **Each Design Spec has Broken Configs.** Each `<Name>.<mutation>.broken.cfg` turns off one guard and names the property that must fail. A check that never failed proves nothing.
- **One runner.** `bun run check:spec` finds each `*.tla`, expects its `.cfg` to pass and each Broken Config to fail on its named property. A new Design Spec needs no change to the runner.
- **It is a PR gate,** with a budget of 60 s for the whole run. If a Design Spec goes over it, make the bounds smaller. Do not make the check advisory.

## The Session Refresh Design Spec

It checks the cross-tab design of [ADR-0009](./0009-session-lifecycle-is-an-xstate-machine.md):

1. **`OneRequestPerToken`** (invariant): at most one refresh request for each stale Access Token. A `Failed` request does not count, because the server did not use the refresh token.
2. **`NoWriteOverOtherSession`** (invariant): a refresh response never writes over a Session that ended or that changed in another tab.
3. **`RefreshEnds`** (liveness): when the server responds, each refreshing tab returns to `idle`.

The bounds are 2 tabs, 3 Access Token generations and 1 request in flight for each tab. The two Broken Configs turn off the Session Lock and the store read after the request.

The spec leaves out these known limits of the design:

- **A reload while the tab refreshes.** The new page can send the same refresh token again. With `Reload` allowed in each phase, `OneRequestPerToken` fails. Only the server can fix this ([ADR-0009](./0009-session-lifecycle-is-an-xstate-machine.md)).
- **A login in another tab while a tab is in `ending`.** `End` then writes over the new Session.
- **The store read after the request and the write are one step,** and so are the steps of `LOGIN` and `SIGN_OUT`. The code runs each in one task.
- The network, the internals of Web Locks, and timeouts.

## The Conformance Check

A Spec Check tells that the model keeps its promises. The Conformance Check tells that the real code takes only steps that the model allows.

- **It runs inside the Model Test.** Each run keeps a trace in memory, and at the end it calls everystate `conform()` on the trace. A mismatch fails the run, so fast-check shrinks it and prints its Replay Line.
- **Observations hold state only, one for each Model event:** `store`, `view`, `phase` and `nextToken`. Action names would copy a part of the spec into the test and could hide a disagreement. With state only, everystate finds the steps (up to 3 hidden steps for each event).
- **`nextToken` is necessary.** Without it, hidden logins and sign-outs can use up generations while the store is empty, and the search grows at each observation. One run went over 100 000 states. With `nextToken` it took 2 states.
- **Each login and refresh gets a unique Access Token** in the two-tab Model Test. The code tells Sessions apart by the token, and the spec by the generation, so equal tokens would not match.
- **20 runs (`ioPropertyParameters()`, [ADR-0008](./0008-property-tests-use-fast-check.md)).** 100 runs went past the Vitest timeout on CI. Do not make the timeout longer (a lint rule forbids it), and do not make the check advisory.

A pass covers only the runs that fast-check made. It is a test, not a proof.

## Considered Options

- **TLC or Apalache** — rejected. Both need Java on each machine and in CI. everystate is one npm package, uses the same input as TLC, and gives a JSON result. We can still run TLC on the same files.
- **Design Specs in `docs/`** — rejected. They must be next to the code that they describe.
- **Conformance from trace files and a separate script** — replaced. The script ran only in CI, did not shrink a failure, and gave no Replay Line.
- **Probes in production code that log each spec step** — rejected. The Model and the SUT Adapter stay in the test file ([ADR-0010](./0010-model-tests-use-xstate-test.md)).

## Consequences

- A change to the refresh actor, `withStoredSession`, `refreshUnderLock`, `applyRefreshResult` or `SessionLock.withLock` needs a look at `SessionRefresh.tla`.
- A change to the spec variables `store`, `view`, `phase` or `nextToken` needs the same change in the SUT Adapter. An event of more than 4 spec steps needs a larger `hidden`.
- Stryker and fallow do not read `.tla` or `.cfg` files.
