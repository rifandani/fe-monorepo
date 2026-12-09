# Spec Checks

A Spec Check runs `everystate` (a TLA+ model checker) on a **Design Spec**: a small `.tla` model of a design and its `.cfg`. It makes every order of the model's steps up to fixed bounds, and reports the shortest order that breaks a property. [ADR-0019](../adr/0019-spec-checks-use-everystate.md) defines the vocabulary (Design Spec, Spec Check, Conformance Check, Broken Config). The `formal-verification` skill (`.claude/skills/formal-verification/SKILL.md`) tells how to write a Design Spec.

Example: `packages/core/src/lib/session/SessionRefresh.tla` (the cross-tab Session Refresh).

## The rule

**A pass covers the model at its bounds only.** It does not tell that the code is the same as the model, and it does not tell anything about larger bounds. Keep the Model Test of the same flow (ADR-0011): it checks the real code.

## How to run

```sh
bun run check:spec
```

It finds each `*.tla` that git knows, runs `<Name>.cfg` (it must pass) and each `<Name>.<mutation>.broken.cfg` (it must fail on the property that it names). It exits 1 on any other result. The `spec` job in `ci.yml` runs it on each pull request.

To run one config and see the full output:

```sh
cd packages/core/src/lib/session
npx everystate SessionRefresh.tla                                       # reads SessionRefresh.cfg
npx everystate -config SessionRefresh.no-lock.broken.cfg SessionRefresh.tla
npx everystate -json SessionRefresh.tla                                 # one JSON result on the last line
```

Exit codes: 0 no violation, 11 deadlock, 12 invariant, 13 liveness, 150/151 the `.tla`/`.cfg` does not parse.

## How to read a counterexample

everystate prints the shortest list of states that reaches the violation. Each state names the action that made it. Tell it as a short story in the code's words. For the no-lock Broken Config:

```
State 2: <RequestRejected(a)>  phase = (a :> "waiting" @@ b :> "idle")
State 3: <Acquire(a)>          phase = (a :> "requesting" @@ b :> "idle"), requests = <<1, 0, 0>>
State 4: <RequestRejected(b)>  phase = (a :> "requesting" @@ b :> "waiting")
State 5: <Acquire(b)>          phase = (a :> "requesting" @@ b :> "requesting"), requests = <<2, 0, 0>>
```

(Shortened: the real output prints every variable in every state.)

Read: tab a gets a 401 for token 1, reads the store and sends a refresh. Before the response, tab b gets a 401 for token 1 too. With no lock, tab b reads the store, which still holds token 1, and sends a second refresh with the same refresh token.

Then decide against the code: is it a real bug, or did the model allow a step that the code cannot take? If the model is wrong, fix the model. If the code is wrong, do not weaken the property: report the counterexample, and fix the code in its own change.

## How to add a Broken Config

1. Add a constant to the Design Spec that turns off one guard (for example `Lock`), and use it in the action. Set it to `TRUE` in `<Name>.cfg`.
2. Copy `<Name>.cfg` to `<Name>.<mutation>.broken.cfg`, and set the constant to `FALSE`.
3. Add a line `\* expect: <property>` with the invariant that must fail, or `liveness` or `deadlock`.
4. Run `bun run check:spec`. Read the counterexample, and confirm that it is the failure that the guard stops.

## How to add a Design Spec

1. Put `<Name>.tla` and `<Name>.cfg` beside the code that they describe. The module name must be `<Name>`.
2. Name each action and variable as the code does, and write in a comment which function each action stands for.
3. Put the bounds as constants in the `.cfg`. Keep the whole `check:spec` run under 60 s.
4. Add at least one Broken Config.
5. Write the bounds, the properties and what the spec leaves out in an ADR, or in the ADR of the flow.

No change to `tools/spec/check-spec.ts` is necessary.
