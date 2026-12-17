# Engineering

The testing and tooling vocabulary of the whole monorepo. It is not about one app or package, so it lives in `docs/`.

## Language

(See [spa](../apps/spa/GLOSSARY.md) for Route Test.)

### Testing Ladder

**Testing Ladder**: The ordered list of checks in this repo, from the fastest and most local (typecheck) to the slowest and least local (DAST) ([ADR-0013](./adr/0013-the-testing-ladder.md)). _Avoid_: test pyramid, test strategy

**Rung**: One check on the **Testing Ladder**. A lower **Rung** runs sooner, runs faster, and points to a smaller part of the code when it fails. _Avoid_: level, layer, tier

**Lowest Rung**: For a failure kind, the lowest **Rung** that can catch it. _Avoid_: right test, best test

### Test doubles

**Network Boundary**: The place where a request leaves the process. A fake at this place lets all the code that builds and parses the request run ([ADR-0002](./adr/0002-network-boundary-mocking-with-msw.md)). _Avoid_: API mock, network mock

**Module Boundary**: The place where one import is replaced by a fake. A fake at this place skips all the work of the replaced module. _Avoid_: module mock, stub

### Unit tests

**Example Test**: A test with chosen inputs and an exact expected output. It shows how to use the code ([ADR-0008](./adr/0008-property-tests-use-fast-check.md)). _Avoid_: unit test (each **Property Test** is also a unit test), static test

**Property Test**: A test that states a rule that is always (or never) true for a family of inputs. The tool makes the inputs and shrinks a failure to a minimal counterexample. _Avoid_: fuzz test, random test, generative test

**Differential Property**: A **Property Test** that states that the code and an independent oracle give the same result for each input. The oracle is a platform API, a library, or a reference model with a different algorithm. _Avoid_: differential test, oracle test, back-to-back test

**Replay Line**: The last line of a failed **Property Test** report: one shell command that runs only that test again, with the seed that failed. _Avoid_: repro command, seed line

### Model Tests

**Model Test**: A test that runs a **Model** and the real code side by side with the same events, and compares them after each step ([ADR-0010](./adr/0010-model-tests-use-xstate-test.md)). _Avoid_: MBT, state machine test, statechart test

**Model**: A statechart, written in the test file, that is the spec of the expected behavior in a **Model Test**. It is never the machine under test: a **Model** that is the code agrees with the code. _Avoid_: test model, oracle machine

**SUT Adapter**: The part of a **Model Test** that turns each **Model** event into calls on the real code, and reads back what the code shows. _Avoid_: driver, harness, bridge

**Projection**: The plain value that the **Model** and the real code each reduce to, so that a **Model Test** can compare them. _Avoid_: observation, view

### Spec Checks

**Design Spec**: The TLA+ spec and its configuration that describe one design ([ADR-0017](./adr/0017-spec-checks-use-everystate.md)). _Avoid_: model, TLA model

**Spec Check**: One model-checker run on a **Design Spec**, at stated bounds. _Avoid_: model check

**Conformance Check**: A check of a trace of one run of the real code against a **Design Spec**. _Avoid_: trace validation

**Broken Config**: A configuration of a **Design Spec** that turns off one guard, on which the **Spec Check** must fail. _Avoid_: mutant, negative spec

### Mutation testing

**Candidate Survivor**: A mutant that Stryker reports as `Survived`, and that nobody has reproduced by hand. It is not a finding until a person applies the mutation and sees that its covering tests still pass ([ADR-0003](./adr/0003-mutation-testing-is-advisory.md)). _Avoid_: survivor, missed mutant, coverage gap

**Equivalent Mutant**: A mutation that cannot change the observable behavior, so no test can kill it. Usually it is on a branch that cannot be reached. _Avoid_: false positive, unkillable, noise

### Agent skills

**Manual Skill**: A skill that an agent cannot start by itself. A person calls it, or a **Router Skill** or a doc points to its file. _Avoid_: disabled skill, user-only skill

**Router Skill**: The one automatic skill of a group of skills, and the entry point to its **Manual Skills**. _Avoid_: entry skill, index skill, overview skill
