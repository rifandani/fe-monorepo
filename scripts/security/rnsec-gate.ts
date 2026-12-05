#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";

import {
  formatGateResult,
  isFailOn,
  readRnsecReport,
} from "./rnsec-gate-core.ts";

const EXIT_TOOL_ERROR = 2;

const repoRoot = path.resolve(import.meta.dirname, "../..");
const scanPath = process.env.RNSEC_PATH ?? "apps/expo";
const failOn = (process.env.RNSEC_FAIL_ON ?? "high").toLowerCase();
const sarifPath = process.env.RNSEC_SARIF ?? "";

if (!isFailOn(failOn)) {
  console.error(
    `::error::invalid RNSEC_FAIL_ON=${failOn} (use high|medium|low|none)`
  );
  process.exit(EXIT_TOOL_ERROR);
}

const rnsecDecidesNothing = ["--fail-on", "none"];

const sarifArgs =
  sarifPath === "" ? [] : ["--sarif", path.resolve(repoRoot, sarifPath)];

const proc = spawnSync(
  path.resolve(repoRoot, "node_modules/.bin/rnsec"),
  [
    "scan",
    "--path",
    path.resolve(repoRoot, scanPath),
    "--json",
    ...rnsecDecidesNothing,
    ...sarifArgs,
    ...process.argv.slice(2),
  ],
  {
    cwd: repoRoot,
    encoding: "utf-8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  }
);

if (proc.error !== undefined || proc.status !== 0) {
  console.error(
    `::error::rnsec failed (exit ${proc.status ?? "none"}) ${proc.error?.message ?? ""}`
  );
  console.error((proc.stderr ?? "").slice(-2000));
  process.exit(EXIT_TOOL_ERROR);
}

const report = readRnsecReport(proc.stdout ?? "");

if (!report.ok) {
  console.error(`::error::${report.error}`);
  console.error((proc.stdout ?? "").slice(0, 2000));
  process.exit(EXIT_TOOL_ERROR);
}

const { passed, lines } = formatGateResult({
  report: report.value,
  failOn,
  repoRoot,
  scanPath,
  githubAnnotations: process.env.GITHUB_ACTIONS === "true",
});

const output = lines.join("\n");

if (passed) {
  console.log(output);
  process.exit(0);
}

console.error(output);

process.exit(1);
