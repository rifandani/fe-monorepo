#!/usr/bin/env bun
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { judgeConform, planConformance } from "./check-conform-core.ts";
import type { ConformCheck } from "./check-conform-core.ts";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const bin = (name: string) => path.resolve(repoRoot, "node_modules/.bin", name);
const started = performance.now();
const RECORDED_RUNS = 500;

const gitFiles = (...patterns: string[]) => {
  const listed = spawnSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", ...patterns],
    { cwd: repoRoot, encoding: "utf-8" }
  );

  if (listed.status !== 0) {
    console.error(`::error::git ls-files failed: ${listed.stderr}`);
    process.exit(1);
  }

  return listed.stdout.split("\n").filter(Boolean);
};

const traceDir = mkdtempSync(path.join(os.tmpdir(), "conform-"));
const modelTests = gitFiles("*.model.unit.test.ts");

const recording = spawnSync(bin("vitest"), ["run", ...modelTests], {
  cwd: repoRoot,
  encoding: "utf-8",
  env: {
    ...process.env,
    CONFORM_TRACE_DIR: traceDir,
    FC_NUM_RUNS: process.env.FC_NUM_RUNS ?? String(RECORDED_RUNS),
  },
  maxBuffer: 64 * 1024 * 1024,
});

if (recording.status !== 0) {
  console.error(recording.stdout.slice(-4000));
  console.error(recording.stderr.slice(-4000));
  console.error("FAIL  the Model Tests failed, so no trace was checked");
  process.exit(1);
}

const recorded = readdirSync(traceDir, { recursive: true, encoding: "utf-8" })
  .filter((file) => file.endsWith(".jsonl"))
  .map((file) => path.join(traceDir, file))
  .toSorted();

const plan = planConformance(
  gitFiles("*.tla", "*.cfg", "*.jsonl"),
  recorded.map((trace) => trace.split(path.sep).join("/"))
);

const runCheck = (check: ConformCheck) => {
  const run = spawnSync(
    bin("everystate"),
    [
      "conform",
      "-trace",
      path.resolve(repoRoot, check.trace),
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

  const verdict = judgeConform(check, run.status ?? -1);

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
const passed = failed === 0 && plan.problems.length === 0;

if (plan.checks.length === 0) {
  console.error("FAIL  no Conformance Check found");
  process.exit(1);
}

console.log(
  `${String(plan.checks.length)} Conformance Checks, ${String(failed)} failed, ${String(plan.problems.length)} problems, ${seconds} s`
);

if (passed) {
  rmSync(traceDir, { recursive: true, force: true });
} else {
  console.error(`The recorded traces are in ${traceDir}`);
}

process.exit(passed ? 0 : 1);
