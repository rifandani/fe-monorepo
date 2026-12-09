# Property Tests use fast-check

Unit tests use [fast-check](https://fast-check.dev/) through `@fast-check/vitest` for Property Tests and for random values that a test does not care about. Effect files use `it.effect.prop` from `@effect/vitest`, which runs on Effect's own engine. `vitest.fast-check.ts` gives both engines one seed policy and one run budget. Route Tests have no Property Tests: each run mounts the whole app, so 100 runs are too slow.

**Property Test**, **Example Test**, **Differential Property** and **Replay Line** are defined in [`docs/GLOSSARY.md`](../GLOSSARY.md).

## Decisions

- **Two engines, one for each kind of file.** In an Effect file, an oxlint rule forbids `Effect.runPromise`, so `test.prop` cannot run the program. `it.effect.prop` also gives the test runtime of `it.effect` (scope, `TestClock`, layer cleanup), and Schemas give its arbitraries (`Arbitrary.schema(...)`).
- **`it` for examples, `test.prop` for properties.** Do not use the `it` of `@fast-check/vitest`. It runs each test `numRuns` times, so with a global budget each Example Test ran up to 1000 times, and tests with mocks failed.
- **Run budget.** The default is 100 runs. `FC_NUM_RUNS` overrides it (`bun run test:unit:fuzz` uses 1000). A property that goes through MSW in each run uses `ioPropertyParameters()` (20 runs). That helper reads the global `numRuns` first, so `FC_NUM_RUNS` and the Stryker budget still win.
- **A random seed in each run, locally and in CI**, so each run tries new inputs. `FC_SEED` replays a failure. The cost: a Property Test can fail on an unrelated pull request. The Replay Line makes it cheap to reproduce, and it is a real bug.
- **A fixed seed and 10 runs under Stryker.** `@fast-check/vitest` puts the seed in the test name, and Stryker matches tests by name between runs. A fixed seed also removes one cause of verdict changes ([ADR-0003](./0003-mutation-testing-is-advisory.md)).
- **Shrinking stays on**, so a failure shows the smallest counterexample. A plugin adds the Replay Line to the report.
- **Known bugs.** A bug that a property finds, and that the current task does not fix, gets an `it.fails("… (known bug)")` on its smallest example. The property is narrowed, with a comment that names the bug.
- **Arbitraries.** Use the defaults. Prefer constrained arbitraries and `map` to `filter` and `fc.pre`. Build inputs whose result you know. Do not copy the code under test into the test.
- **Differential Properties** are the one exception: a test can compare the code with an independent oracle (a platform API, a library, or a model with a different algorithm). A copy of the code is not an oracle, because it has the same bugs.

## Consequences

- The name of a `test.prop` test changes with the seed. Filter with its stable start (`-t "should …"`), as the Replay Line does.
- An Effect failure ends with `Replay: [0,"<seed>",…]`, not the Replay Line. The second value is the seed for `FC_SEED`.
- A new fast-check global setting that both engines must share goes in `vitest.fast-check.ts` for both engines.
- `fetch` changes an HTTP 407 into a network error, so the status arbitraries of the `Http` tests leave out 407.

## Considered Options

- **A fixed seed everywhere** — rejected. It finds fewer bugs over time.
- **A global `numRuns: 100`** — rejected. It also runs each test that uses a random value 100 times.
- **`endOnFailure: true`** — rejected. A failure shows the first input that fails, not the smallest one.
