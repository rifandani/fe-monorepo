# Unit tests are pure module logic only

Unit tests (`*.unit.test.ts`) test pure module logic in Node: utils, libs, registries, plain classes, query and mutation option factories, and Atom stores through their registry helpers. They do not render React components or hooks, and they use no DOM shim and no browser mode. UI behavior goes in Route Tests ([ADR-0007](./0007-route-tests-run-in-vitest-browser-mode.md)). We keep the unit suite in Node because it is fast, and a failure points to one module.

Coverage is a floor, not a target. The `coverage.include` allowlist in `vitest.config.ts` is the definition of business logic. The thresholds are set below the measured value, per file. Thus a real drop fails CI, but a new file that is not fully covered does not. A target ("must hit 100%") makes people write tests that only add to the number.

## Consequences

- **Logic Seam.** A framework entry point holds no logic. It calls a plain `.ts` file next to it, and that file is tested and measured. Logic that stays in the entry point is not measured, and this tells you to move it out.
- **Schema-only files are not measured.** An import runs every line of a file that only declares schemas, so it scores 100% with no assertion. Mutation testing found this ([ADR-0003](./0003-mutation-testing-is-advisory.md)). Thus each `schemas.ts` is in `coverage.exclude`.
- **Coverage runs on the whole suite only** (`bun test:unit:cov`). Vitest reads coverage options only from the root config, so `--project <name> --coverage` shows the other projects at 0%.
- **To skip unreachable defensive code,** use `/* v8 ignore next -- @preserve */`. Without `@preserve`, the transform removes the comment.
- **UI behavior is checked before a merge by Route Tests, not by this suite.** Route Tests run on each pull request ([ADR-0007](./0007-route-tests-run-in-vitest-browser-mode.md)). They do not collect coverage, so the coverage report shows only module logic.
- **Test files share a worker, except the expo files that replace modules.** Set `isolate` in the config of each project: a Vitest project does not read `isolate`, `pool` or `maxWorkers` from the root config. The `expo` project keeps isolation, because its tests replace native modules with `vi.mock`, and a replaced module stays in the worker for the next file. `vitest doctor` recommends `isolate: false` for all projects, but the expo tests then fail in some file orders. In the other projects, restore each global that a test changes.
- **`expo-shared` runs the stateless expo files with shared workers.** The list is `statelessTests` in `apps/expo/vitest.config.ts`. A new file is isolated until you add it. Add only a file that uses no `vi.mock` and no `vi.resetModules`, and remove a file when it starts to use one of them. Then run `vitest run --project expo-shared --maxWorkers=1 --sequence.shuffle.files` some times.
- **`bun run spa:test:unit` runs one file at a time.** The spa files are few and short, so more workers cost more time than they save.
- **`bun run test` uses half of the CPU cores,** so that other work can continue on the same computer. It is not slower, because fewer workers start. CI uses `test:unit:cov`, which has no limit.

## Considered Options

- **React Testing Library for components and hooks** — rejected. It is slower, it needs a DOM shim, and a DOM shim is not a real browser. Route Tests cover UI behavior in a real browser.
- **jsdom or happy-dom as the default environment** — rejected. Node is faster for pure logic.
