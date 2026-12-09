#!/usr/bin/env bun
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

import { judgeRun, planChecks, readExpectation } from "./check-spec-core.ts";
import type { SpecCheck } from "./check-spec-core.ts";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const everystate = path.resolve(repoRoot, "node_modules/.bin/everystate");
const started = performance.now();

const listed = spawnSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "*.tla", "*.cfg"],
  { cwd: repoRoot, encoding: "utf-8" }
);

if (listed.status !== 0) {
  console.error(`::error::git ls-files failed: ${listed.stderr}`);
  process.exit(1);
}

const plan = planChecks(listed.stdout.split("\n").filter(Boolean));

const expectationOf = (check: SpecCheck) =>
  check.kind === "broken"
    ? readExpectation(
        readFileSync(path.resolve(repoRoot, check.config), "utf-8")
      )
    : undefined;

const runCheck = (check: SpecCheck) => {
  const run = spawnSync(
    everystate,
    [
      "-json",
      "-config",
      path.basename(check.config),
      path.basename(check.spec),
    ],
    {
      cwd: path.resolve(repoRoot, path.dirname(check.spec)),
      encoding: "utf-8",
      maxBuffer: 64 * 1024 * 1024,
    }
  );

  const verdict = judgeRun(check, expectationOf(check), {
    exitCode: run.status ?? -1,
    stdout: run.stdout,
  });

  console.log(verdict.summary);

  if (!verdict.passed) {
    console.error(run.stdout.slice(-4000));
    console.error(run.stderr.slice(-2000));
  }

  return verdict;
};

const verdicts = plan.checks.map(runCheck);

for (const problem of plan.problems) {
  console.error(`FAIL  ${problem}`);
}

const seconds = ((performance.now() - started) / 1000).toFixed(1);
const failed = verdicts.filter((verdict) => !verdict.passed).length;

if (plan.checks.length === 0) {
  console.error("FAIL  no Design Spec found");
  process.exit(1);
}

console.log(
  `${String(plan.checks.length)} Spec Checks, ${String(failed)} failed, ${String(plan.problems.length)} problems, ${seconds} s`
);

process.exit(failed === 0 && plan.problems.length === 0 ? 0 : 1);
