import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { failureSummary } from "./check-pr-core.ts";

const root = path.resolve(import.meta.dirname, "../..");
const logsDir = path.join(root, "node_modules/.cache/check-pr");

const CHECKS = {
  boundaries: ["bun", "run", "check:boundaries"],
  coverage: ["bun", "run", "test:unit:cov"],
  docs: ["bun", "run", "check:docs"],
  fallow: [
    "fallow",
    "--quiet",
    "--dupes-mode",
    "semantic",
    "--format",
    "compact",
  ],
  head: ["bun", "run", "check:head"],
  lint: ["bun", "run", "lint", "--quiet"],
  lockfile: ["bun", "install", "--frozen-lockfile", "--dry-run"],
  spec: ["bun", "run", "check:spec"],
  typerange: ["bun", "run", "typerange"],
} as const;

const runCheck = async ([name, [program, ...args]]: [
  string,
  readonly [string, ...string[]],
]) => {
  const child = spawn(program, args, {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
  });

  const chunks: Buffer[] = [];

  const collect = (chunk: Buffer) => {
    chunks.push(chunk);
  };

  child.stdout.on("data", collect);
  child.stderr.on("data", collect);
  await once(child, "close");

  const output = Buffer.concat(chunks).toString("utf-8");
  const log = path.join(logsDir, `${name}.log`);
  writeFileSync(log, output);

  const isPass = child.exitCode === 0;

  console.log(
    isPass
      ? `ok    ${name}`
      : `FAIL  ${name} (full output: ${path.relative(root, log)})\n${failureSummary(output)}\n`
  );

  return isPass;
};

mkdirSync(logsDir, { recursive: true });

const passes = await Promise.all(Object.entries(CHECKS).map(runCheck));
const failed = passes.filter((isPass) => !isPass).length;

console.log(
  `check:pr: ${String(passes.length)} checks, ${String(failed)} failed`
);

process.exitCode = failed === 0 ? 0 : 1;
