# Mutation testing is advisory

We run [StrykerJS](https://stryker-mutator.io/) with the Vitest runner. Coverage tells that a test ran a line. Stryker tells if a test sees a wrong value on that line. Stryker is advisory: it runs only on demand (`mutation.yml`, `workflow_dispatch`), `break` is `null`, and no score can fail anything.

It is not a gate because its verdicts are not stable. [stryker-js#6073](https://github.com/stryker-mutator/stryker-js/issues/6073) reports that the same mutant changes between `Survived` and `Killed` across identical runs. Under load, a mutant run can collect its tests and not run them, and the runner then reports `Survived`. A flaky gate gets turned off. Thus coverage is the floor we enforce ([ADR-0001](./0001-unit-tests-are-pure-module-logic.md)), and the mutation score is a ceiling we read.

**Candidate Survivor** and **Equivalent Mutant** are defined in [`docs/GLOSSARY.md`](../GLOSSARY.md).

## Decisions

- **The scope comes from the coverage allowlist.** `stryker.config.mjs` reads `coverage.include` and `coverage.exclude` from `vitest.config.ts`. A copied list would drift, and in the wrong direction: a new, weakly tested file would not be mutated, and the score would go up. There are no mutation-only exclusions. To change the scope, change the coverage allowlist. Exclude a file only after you read a report for it: a folder name is not evidence.
- **Do not sort work by score.** A low score often means many string literals, not risk. Read the list of survivors. A mutator class is a hint, not a filter: some `StringLiteral` survivors change behavior. Thus `mutator.excludedMutations` stays `[]`.
- **Suppress only an Equivalent Mutant, at its line, with a proof:** `// Stryker disable next-line <Mutator>: <proof>`. If you cannot write a one-sentence proof, the survivor is a missing test. Suppress the smallest thing that is equivalent, not `all`.
- **Some settings make verdicts stable, at a cost in time:** `disableBail: true`, `concurrency: 2` and `incremental: false`. #6073 and [#6146](https://github.com/stryker-mutator/stryker-js/pull/6146) show that bail-aborted runs and load cause the lost runs. Incremental mode would keep a false survivor in the baseline. Look at these settings again when #6146 ships.

## Consequences

- **Keep the `@workspace/core` aliases in the Vitest configs** (`vitest.core-aliases.ts`). Stryker copies the repo into `.stryker-tmp` and links `node_modules`, so package resolution in the copy reaches the real, unmutated `packages/core`. The aliases resolve to the copy. If you remove them, mutants in core do not reach the app tests, and no test fails to tell you.
- **`-m` / `--mutate` replaces the scope.** It does not narrow it. Thus there are no scripts that narrow the scope. The `mutate` input of the workflow is for one-time checks, and its results are not comparable with a full run.
- **`v8 ignore next` and `Stryker disable next-line` cannot stack.** Each applies to the next line, so the top comment applies to the other comment. Put `Stryker disable` … `Stryker restore` around the `v8 ignore`.
- **`// Stryker restore` must come before a statement.** At the end of a block, Babel attaches it to the statement before it, and the `disable` continues to the end of the file.
- **Stryker.NET syntax does not work here.** `// Stryker disable once all` does nothing in JS. Use `next-line`.
- **Workarounds with a removal condition:** `plugins` names the Vitest runner, because the bun package store hides it from the default plugin search. `tsconfigFile` is `""`, because of [#6111](https://github.com/stryker-mutator/stryker-js/issues/6111) on `typescript@7`. `ignorePatterns` skips links that `fs.copyFile` cannot copy.
- **Property Tests use a fixed seed and 10 runs under Stryker** ([ADR-0008](./0008-property-tests-use-fast-check.md)).

## Considered Options

- **A mutation-score gate on pull requests or on `main`** — rejected while #6073 is open.
- **One Stryker config for each project** — rejected. Core is used by all apps, so the app tests kill core mutants too.
- **Patch the runner with #6146** — rejected. We would own a fork of an unmerged change.
- **`@stryker-mutator/typescript-checker`** — rejected while #6111 is open.
- **`ignoreStatic: true`** — rejected. It marks static mutants as `Ignored`. It does not test them.
