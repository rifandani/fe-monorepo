#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";

import {
  RELEASE_BRANCH,
  decideRelease,
  decodeWorkflowRuns,
  reportRelease,
} from "./release-gate-core.ts";
import type { ReleaseRuns, WorkflowRun } from "./release-gate-core.ts";

const EXIT_STOP = 1;
const EXIT_TOOL_ERROR = 2;

const RUN_FIELDS =
  "databaseId,headSha,headBranch,status,conclusion,createdAt,url";

const readMinutes = (name: string, fallback: number): number => {
  const value = Number(process.env[name] ?? fallback);

  if (!Number.isFinite(value) || value < 0) {
    console.error(`::error::${name} must be a number of minutes, 0 or more`);
    process.exit(EXIT_TOOL_ERROR);
  }

  return value;
};

const exec = (command: string, args: readonly string[]): string => {
  const proc = spawnSync(command, args, {
    encoding: "utf-8",
    maxBuffer: 16 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });

  if (proc.status !== 0) {
    console.error(
      `::error::${[command, ...args].join(" ")} failed: ${String(proc.error ?? proc.stderr).slice(-2000)}`
    );
    process.exit(EXIT_TOOL_ERROR);
  }

  return proc.stdout;
};

const listRuns = (workflowFile: string, filter: readonly string[]) =>
  decodeWorkflowRuns(
    exec("gh", [
      "run",
      "list",
      "--workflow",
      workflowFile,
      "--branch",
      RELEASE_BRANCH,
      ...filter,
      "--limit",
      "20",
      "--json",
      RUN_FIELDS,
    ])
  );

const fetchRuns = (sha: string): ReleaseRuns => {
  const ofCommit = (workflowFile: string): readonly WorkflowRun[] =>
    listRuns(workflowFile, ["--commit", sha]);

  return {
    ci: ofCommit("ci.yml"),
    e2e: ofCommit("e2e.yml"),
    security: ofCommit("security.yml"),
    dast: listRuns("dast.yml", ["--status", "completed"]),
  };
};

const { values } = parseArgs({
  options: { sha: { type: "string" } },
});

const sha = values.sha ?? exec("git", ["rev-parse", "HEAD"]).trim();
const timeoutMinutes = readMinutes("RELEASE_GATE_TIMEOUT_MINUTES", 30);
const intervalMinutes = readMinutes("RELEASE_GATE_INTERVAL_MINUTES", 0.5);
const annotate = process.env.GITHUB_ACTIONS === "true";
const deadline = Date.now() + timeoutMinutes * 60_000;

console.log(`Release gate for ${sha} on ${RELEASE_BRANCH}`);

const poll = async (): Promise<void> => {
  const report = reportRelease(decideRelease({ sha, runs: fetchRuns(sha) }), {
    annotate,
    expired: Date.now() >= deadline,
    timeoutMinutes,
  });

  console.log(report.lines.join("\n"));

  if (report.outcome === "wait") {
    await delay(intervalMinutes * 60_000);
    await poll();

    return;
  }

  process.exitCode = report.outcome === "pass" ? 0 : EXIT_STOP;
};

await poll();
