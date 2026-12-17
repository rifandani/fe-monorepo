import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { text } from "node:stream/consumers";

import { editedFiles } from "./edited-files.ts";

const BLOCKING_EXIT_CODE = 2;
const MAX_LINES = 50;

const root = path.resolve(import.meta.dirname, "../..");

const files = editedFiles(await text(process.stdin), root).filter((file) =>
  existsSync(file)
);

if (files.length > 0) {
  const lint = spawnSync(
    path.join(root, "node_modules/.bin/ultracite"),
    [
      "fix",
      "--disable-nested-config",
      "--no-error-on-unmatched-pattern",
      ...files,
    ],
    { cwd: root, encoding: "utf-8" }
  );

  if (lint.status !== 0) {
    const output = `${lint.stdout ?? ""}${lint.stderr ?? ""}${lint.error?.message ?? ""}`;
    const lines = output.trimEnd().split("\n").slice(-MAX_LINES);

    process.stderr.write(`${lines.join("\n")}\n`);

    process.exitCode = BLOCKING_EXIT_CODE;
  }
}
