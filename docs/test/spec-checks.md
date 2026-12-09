# Spec Checks

A Spec Check runs `everystate` (a TLA+ model checker) on a **Design Spec** (a `.tla` model of a design and its `.cfg`). It tries every order of steps up to fixed bounds and prints the shortest order that breaks a property. See [ADR-0019](../adr/0019-spec-checks-use-everystate.md) for the terms and decisions, and the `formal-verification` skill for how to write a Design Spec.

Example: `packages/core/src/lib/session/SessionRefresh.tla`.

**A pass covers the model at its bounds only.** It does not prove that the code agrees with the model. Keep the Model Test of the same flow (ADR-0011).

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

A Spec Check does not read the code. A Conformance Check does: the Model Test records what the real code did, and `everystate conform` checks that each recorded run is a behavior of the Design Spec. See "The Conformance Check" in ADR-0019.

```sh
bun run check:conform
```

It runs each `*.model.unit.test.ts` with `CONFORM_TRACE_DIR` set (500 runs; set `FC_NUM_RUNS` to change it), then checks each trace against `<Name>.conform.cfg`, and each `<Name>.<mutation>.broken.jsonl` must not conform (exit 20). CI runs it in the `spec` job.

To check one trace by hand:

```sh
cd packages/core/src/lib/session
npx everystate conform -trace SessionRefresh.second-acquire.broken.jsonl -config SessionRefresh.conform.cfg SessionRefresh.tla
```

### Read a failure

The report names the first line that the spec does not allow, the state before it, and the steps that the spec allows there. On a failure the runner keeps the traces and prints their folder. Read the failing trace from the top as a story of the two tabs, as for a counterexample. Then compare with the code, and find the side that is wrong:

- The code took a step that the design does not allow. Fix the code in a separate change.
- The Design Spec does not describe the code. Fix the spec and ADR-0019.
- The recorder in the Model Test writes the wrong step. Fix the recorder. Do not add `-hidden` or `-stutter` to make a trace pass.

### Add a Conformance Check to a Design Spec

1. In its Model Test, write one JSON line for each step of the Design Spec to `$CONFORM_TRACE_DIR/<Name>/<run>.jsonl` when `CONFORM_TRACE_DIR` is set. Use the action and variable names of the spec, and the state that the code shows.
2. Add `<Name>.conform.cfg` next to the `.tla`, with bounds that no recorded run reaches.
3. Add at least one `<Name>.<mutation>.broken.jsonl` with a step that the spec does not allow.

## Add a Design Spec

1. Put `<Name>.tla` and `<Name>.cfg` next to the code. Use the names of the code for actions and variables, and add a comment on each action that names its function.
2. Put the bounds in the `.cfg`. Keep the full `check:spec` run under 60 s.
3. Add at least one Broken Config.
4. Write the bounds, the properties and the parts that the spec does not include in an ADR.
