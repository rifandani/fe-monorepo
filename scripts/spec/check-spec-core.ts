import path from "node:path";

import { Option, Schema } from "effect";

export interface SpecCheck {
  readonly spec: string;
  readonly config: string;
  readonly kind: "pass" | "broken";
}

interface CheckPlan {
  readonly checks: readonly SpecCheck[];
  readonly problems: readonly string[];
}

interface SpecRun {
  readonly exitCode: number;
  readonly stdout: string;
}

interface Verdict {
  readonly passed: boolean;
  readonly summary: string;
}

const BROKEN_SUFFIX = ".broken.cfg";

const EXIT_CODES = new Map([
  ["ok", 0],
  ["assume", 10],
  ["deadlock", 11],
  ["invariant", 12],
  ["liveness", 13],
]);

const isSkipped = (file: string) =>
  file
    .split("/")
    .some(
      (segment, index) =>
        segment.startsWith(".") ||
        segment === "node_modules" ||
        (index === 0 && segment === "repos")
    );

const moduleName = (file: string) =>
  path.posix.basename(file).split(".")[0] ?? "";

const specOf = (config: string) =>
  path.posix.join(path.posix.dirname(config), `${moduleName(config)}.tla`);

export const planChecks = (files: readonly string[]): CheckPlan => {
  const visible = files.filter((file) => !isSkipped(file)).toSorted();
  const present = new Set(visible);
  const specs = visible.filter((file) => file.endsWith(".tla"));
  const broken = visible.filter((file) => file.endsWith(BROKEN_SUFFIX));

  const missingConfigs = specs.flatMap((spec) => {
    const config = spec.replace(/\.tla$/u, ".cfg");

    return present.has(config) ? [] : [`${spec} has no config ${config}`];
  });

  const orphans = broken.flatMap((config) =>
    present.has(specOf(config))
      ? []
      : [`${config} has no Design Spec ${specOf(config)}`]
  );

  const checks = specs.flatMap((spec): SpecCheck[] => [
    { spec, config: spec.replace(/\.tla$/u, ".cfg"), kind: "pass" },
    ...broken.flatMap((config): SpecCheck[] =>
      specOf(config) === spec ? [{ spec, config, kind: "broken" }] : []
    ),
  ]);

  return {
    checks: checks.filter((check) => present.has(check.config)),
    problems: [...missingConfigs, ...orphans],
  };
};

export const readExpectation = (config: string): string | undefined =>
  /^\\\*\s*expect:\s*(?<property>\S+)\s*$/mu.exec(config)?.groups?.property;

const resultSchema = Schema.fromJsonString(
  Schema.Struct({
    status: Schema.String,
    name: Schema.optional(Schema.NullOr(Schema.String)),
    distinct: Schema.optional(Schema.Finite),
    depth: Schema.optional(Schema.Finite),
  })
);

type SpecResult = typeof resultSchema.Type;

const decodeResult = Schema.decodeUnknownOption(resultSchema);

const lastJsonLine = (stdout: string) =>
  stdout
    .split("\n")
    .map((line) => line.trim())
    .findLast((line) => line.startsWith("{"));

const describeResult = (result: SpecResult) =>
  result.name === undefined || result.name === null
    ? result.status
    : `${result.status} ${result.name}`;

const counts = (result: SpecResult) =>
  `(${String(result.distinct ?? "?")} distinct states, depth ${String(result.depth ?? "?")})`;

const verdict = (check: SpecCheck, passed: boolean, text: string) => ({
  passed,
  summary: `${passed ? "ok  " : "FAIL"}  ${check.config}: ${text}`,
});

export const judgeRun = (
  check: SpecCheck,
  expected: string | undefined,
  run: SpecRun
): Verdict => {
  const decoded = Option.flatMap(
    Option.fromNullishOr(lastJsonLine(run.stdout)),
    decodeResult
  );

  if (Option.isNone(decoded)) {
    return verdict(
      check,
      false,
      `everystate gave no JSON result (exit ${String(run.exitCode)})`
    );
  }

  const result = decoded.value;
  const agrees = EXIT_CODES.get(result.status) === run.exitCode;

  if (check.kind === "pass") {
    return result.status === "ok" && agrees
      ? verdict(check, true, `no violation ${counts(result)}`)
      : verdict(
          check,
          false,
          `expected no violation, got ${describeResult(result)}`
        );
  }

  if (expected === undefined) {
    return verdict(
      check,
      false,
      'a Broken Config needs a "\\* expect: <property>" line'
    );
  }

  const violated = result.name ?? result.status;

  return result.status !== "ok" && agrees && violated === expected
    ? verdict(
        check,
        true,
        `${expected} is violated, as expected ${counts(result)}`
      )
    : verdict(
        check,
        false,
        `expected a violation of ${expected}, got ${describeResult(result)}`
      );
};
