#!/usr/bin/env bun
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { checkHead } from "./head-core.ts";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const files = process.argv.slice(2);

if (files.length === 0) {
  console.error("check:head: give at least one HTML file");
  process.exit(1);
}

const missing = files.filter((file) => !existsSync(path.join(repoRoot, file)));

if (missing.length > 0) {
  console.error(
    `check:head: ${missing.join(", ")} does not exist. For a file in dist, run \`bun spa build\` first.`
  );
  process.exit(1);
}

const problems = files.flatMap((file) =>
  checkHead(readFileSync(path.join(repoRoot, file), "utf-8")).map(
    ({ line, message }) => `::error file=${file},line=${line}::${message}`
  )
);

for (const problem of problems) {
  console.error(problem);
}

console.log(
  `check:head: ${String(files.length)} files, ${String(problems.length)} problems`
);

process.exit(problems.length === 0 ? 0 : 1);
