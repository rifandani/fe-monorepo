# Spec Checks

A **Spec Check** runs `everystate` (a TLA+ model checker) on a **Design Spec** (here, a `.tla` file and its `.cfg`). It tries every order of steps up to fixed bounds and prints the shortest order that breaks a property. [`docs/GLOSSARY.md`](../GLOSSARY.md) defines the terms. See [ADR-0017](../adr/0017-spec-checks-use-everystate.md) for the decisions, and the `formal-verification` skill for how to write a Design Spec.

Example: `packages/core/src/lib/session/SessionRefresh.tla`.

**A pass covers the model at its bounds only.** It does not prove that the code agrees with the model. Keep the Model Test of the same flow ([ADR-0010](../adr/0010-model-tests-use-xstate-test.md)).

## Run

```sh
bun run check:spec
```

For each `<Name>.tla`, `<Name>.cfg` must pass and each `<Name>.<mutation>.broken.cfg` must fail on the property that it names. CI runs this on each pull request.

To see the full output of one config:

```sh
cd packages/core/src/lib/session
npx everystate -config SessionRefresh.no-lock.broken.cfg SessionRefresh.tla
```

## Read a counterexample

Tell the states as a short story in the words of the code. For the no-lock Broken Config:

```
State 2: <RequestRejected(a)>  phase = (a :> "waiting" @@ b :> "idle")
State 3: <Acquire(a)>          phase = (a :> "requesting" @@ b :> "idle"), requests = <<1, 0, 0>>
State 4: <RequestRejected(b)>  phase = (a :> "requesting" @@ b :> "waiting")
State 5: <Acquire(b)>          phase = (a :> "requesting" @@ b :> "requesting"), requests = <<2, 0, 0>>
```

Tab a gets a 401 for token 1 and sends a refresh. Before the response, tab b gets a 401 for token 1. With no lock, tab b reads token 1 from the store and sends a second refresh.

Then compare with the code. If the model allows a step that the code cannot do, fix the model. If the code is wrong, do not weaken the property: fix the code in a separate change.

## Add a Broken Config

1. In the Design Spec, add a constant that turns off one guard (for example `Lock`). Set it to `TRUE` in `<Name>.cfg`.
2. Copy `<Name>.cfg` to `<Name>.<mutation>.broken.cfg` and set the constant to `FALSE`.
3. Add `\* expect: <property>` (an invariant name, `liveness` or `deadlock`).
4. Run `bun run check:spec` and make sure that the counterexample shows the failure that the guard prevents.

## Conformance Check

A Spec Check reads only the model. A Conformance Check also reads the code: the Model Test "Session across tabs" keeps a trace of each run, and calls `conform()` of everystate on it with `SessionRefresh.conform.cfg`. It runs in `bun run test`. See [ADR-0017](../adr/0017-spec-checks-use-everystate.md).

### Read a conform mismatch

The test fails with a fast-check counterexample, a Replay Line and an error like this:

```
The run does not conform to SessionRefresh.tla: mismatch at observation 3.
Before: [{"store":1,"view":{"a":1,"b":1},"phase":{"a":"idle","b":"requesting"},"nextToken":2}]
Observed: {"state":{"store":1,"view":{"a":1,"b":1},"phase":{"a":"requesting","b":"requesting"},"nextToken":2}}
Nearest spec steps: [{"action":"RequestRejected(a)","differs":[{"var":"phase", ...}]}]
Trace (one state for each Model event, the first is the start):
  1: ...
```

1. Find the Model event of the failing observation: observation 1 is the start, and observation `n` is the state after event `n - 1` of the counterexample.
2. Compare `Before` and `Observed`. The numbers are Access Token generations: 1 is the start Session, and 0 is `null`. `nextToken` is the next generation.
3. Read `Nearest spec steps`: the steps that the spec allows here, and the variables in which they differ from the code. In the example, tab a sends a refresh for token 1 while tab b has one in flight. The spec allows only `waiting` for tab a.
4. Run the Replay Line to get the same run again.
5. Fix the side that is wrong: the code (in a separate change), the Design Spec, or the observation in the SUT Adapter. Do not make `hidden` larger, or remove `stutter`, to make a run pass. Change `hidden` only when one Model event really takes more spec steps, and write the reason in [ADR-0017](../adr/0017-spec-checks-use-everystate.md).

An error that says that a run made more Access Token generations than `MaxTokens` is not a mismatch. Make `MaxTokens` in `SessionRefresh.conform.cfg` larger. A `limit` result tells that too many spec states agree with the trace: observe one more variable that the code knows ([ADR-0017](../adr/0017-spec-checks-use-everystate.md) tells why the trace has `nextToken`). Do not make the limit larger.

To add a Conformance Check to another Design Spec, add `<Name>.conform.cfg` (`check:spec` does not run it), keep one state-only observation for each Model event in its Model Test, and call `conform()` in `dispose()`. Add an Example Test with a bad trace that must not conform.

## Add a Design Spec

1. Put `<Name>.tla` and `<Name>.cfg` next to the code. Use the names of the code for actions and variables, and add a comment on each action that names its function.
2. Put the bounds in the `.cfg`. Keep the full `check:spec` run under 60 s.
3. Add at least one Broken Config.
4. Write the bounds, the properties and the parts that the spec does not include in an ADR.
