import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { text } from "node:stream/consumers";

import { editedFiles } from "./edited-files.ts";
import { fixFiles } from "./fix-files.ts";

const BLOCKING_EXIT_CODE = 2;
const MAX_LINES = 50;

const root = path.resolve(import.meta.dirname, "../..");

const STATUS_PREFIX_LENGTH = "XY ".length;

const dirtyFiles = () =>
  spawnSync(
    "git",
    [
      "--no-optional-locks",
      "status",
      "--porcelain",
      "-z",
      "--no-renames",
      "--untracked-files=all",
      "--",
      ":!repos",
    ],
    { cwd: root, encoding: "utf-8" }
  )
    .stdout.split("\0")
    .filter(Boolean)
    .map((entry) => entry.slice(STATUS_PREFIX_LENGTH));

const files = editedFiles(await text(process.stdin), root, {
  now: Date.now(),
  dirtyFiles,
  changedAt: (file) => statSync(file, { throwIfNoEntry: false })?.ctimeMs,
}).filter((file) => existsSync(file));

if (files.length > 0) {
  const { ok, output } = fixFiles(files, (tool, args) => {
    const { error, status, stderr, stdout } = spawnSync(
      path.join(root, "node_modules/.bin", tool),
      args,
      { cwd: root, encoding: "utf-8" }
    );

    return {
      ok: status === 0,
      output: error === undefined ? `${stdout}${stderr}` : error.message,
    };
  });

  if (!ok) {
    const lines = output.trimEnd().split("\n").slice(-MAX_LINES);

    process.stderr.write(`${lines.join("\n")}\n`);

    process.exitCode = BLOCKING_EXIT_CODE;
  }
}
