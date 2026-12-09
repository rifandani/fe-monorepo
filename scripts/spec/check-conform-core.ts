import path from "node:path";

import { isSkipped, moduleName } from "./spec-files.ts";
import type { Verdict } from "./spec-files.ts";

export interface ConformCheck {
  readonly spec: string;
  readonly config: string;
  readonly trace: string;
  readonly kind: "recorded" | "broken";
}

interface ConformPlan {
  readonly checks: readonly ConformCheck[];
  readonly problems: readonly string[];
}

const CONFORM_SUFFIX = ".conform.cfg";

const BROKEN_SUFFIX = ".broken.jsonl";

const EXPECTED_EXIT = { recorded: 0, broken: 20 } as const;

const EXIT_MEANINGS = new Map([
  [0, "conforms"],
  [12, "breaks an invariant"],
  [13, "breaks an action property"],
  [20, "does not conform"],
  [21, "malformed trace"],
  [22, "too many candidate states"],
  [150, "the spec does not parse"],
  [151, "the config does not parse"],
]);

const besideModule = (file: string, suffix: string) =>
  path.posix.join(path.posix.dirname(file), `${moduleName(file)}${suffix}`);

const traceModule = (trace: string) =>
  path.posix.basename(path.posix.dirname(trace));

export const planConformance = (
  files: readonly string[],
  recorded: readonly string[]
): ConformPlan => {
  const visible = files.filter((file) => !isSkipped(file)).toSorted();
  const present = new Set(visible);
  const configs = visible.filter((file) => file.endsWith(CONFORM_SUFFIX));
  const broken = visible.filter((file) => file.endsWith(BROKEN_SUFFIX));
  const modules = new Set(configs.map(moduleName));

  const recordedOf = (config: string) =>
    recorded.filter((trace) => traceModule(trace) === moduleName(config));

  const checks = configs.flatMap((config): ConformCheck[] => {
    const spec = besideModule(config, ".tla");

    if (!present.has(spec)) {
      return [];
    }

    return [
      ...recordedOf(config).map((trace): ConformCheck => ({
        spec,
        config,
        trace,
        kind: "recorded",
      })),
      ...broken.flatMap((trace): ConformCheck[] =>
        besideModule(trace, CONFORM_SUFFIX) === config
          ? [{ spec, config, trace, kind: "broken" }]
          : []
      ),
    ];
  });

  const configProblems = configs.flatMap((config) => {
    const spec = besideModule(config, ".tla");

    if (!present.has(spec)) {
      return [`${config} has no Design Spec ${spec}`];
    }

    return recordedOf(config).length === 0
      ? [`${config} got no recorded trace in a folder ${moduleName(config)}/`]
      : [];
  });

  const brokenProblems = broken.flatMap((trace) => {
    const config = besideModule(trace, CONFORM_SUFFIX);

    return present.has(config)
      ? []
      : [`${trace} has no conformance config ${config}`];
  });

  const recordedProblems = recorded.flatMap((trace) =>
    modules.has(traceModule(trace))
      ? []
      : [
          `${trace} has no conformance config ${traceModule(trace)}${CONFORM_SUFFIX}`,
        ]
  );

  return {
    checks,
    problems: [...configProblems, ...brokenProblems, ...recordedProblems],
  };
};

const describeExit = (exitCode: number) =>
  `exit ${String(exitCode)} (${EXIT_MEANINGS.get(exitCode) ?? "unknown"})`;

export const judgeConform = (
  check: ConformCheck,
  exitCode: number
): Verdict => {
  const expected = EXPECTED_EXIT[check.kind];

  if (exitCode !== expected) {
    return {
      passed: false,
      summary: `FAIL  ${check.trace}: expected ${describeExit(expected)}, got ${describeExit(exitCode)}`,
    };
  }

  return {
    passed: true,
    summary:
      check.kind === "recorded"
        ? `ok    ${check.trace}: conforms to ${path.posix.basename(check.spec)}`
        : `ok    ${check.trace}: does not conform, as expected`,
  };
};
