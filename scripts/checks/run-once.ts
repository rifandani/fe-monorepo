import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import {
  canSave,
  changedFiles,
  checkKey,
  indexedFiles,
  resultName,
  resultsOf,
  withChanges,
} from "./run-once-core.ts";

const MAX_RESULTS = 20;

const root = path.resolve(import.meta.dirname, "../..");
const resultsDir = path.join(root, "node_modules/.cache/checks");
const command = process.argv.slice(2);
const [program = "", ...args] = command;

const git = (gitArgs: readonly string[], input = "") => {
  const run = spawnSync("git", ["--no-optional-locks", ...gitArgs], {
    cwd: root,
    encoding: "utf-8",
    input,
    maxBuffer: 64 * 1024 * 1024,
  });

  return run.status === 0 ? run.stdout : undefined;
};

const installTime = () =>
  statSync(path.join(root, "node_modules/.bun"), { throwIfNoEntry: false })
    ?.mtimeMs;

const hashesOnDisk = (
  changed: readonly string[]
): ReadonlyMap<string, string> | undefined => {
  const present = changed.filter((file) => existsSync(path.join(root, file)));

  if (present.length === 0) {
    return new Map();
  }

  const lines = git(["hash-object", "--stdin-paths"], `${present.join("\n")}\n`)
    ?.split("\n")
    .filter(Boolean);

  return lines?.length === present.length
    ? new Map(present.map((file, at) => [file, lines[at] ?? ""]))
    : undefined;
};

const currentKey = (): string | undefined => {
  const index = git(["ls-files", "--stage", "-z", "--", ":!repos"]);

  const status = git([
    "status",
    "--porcelain",
    "-z",
    "--no-renames",
    "--untracked-files=all",
    "--",
    ":!repos",
  ]);

  if (index === undefined || status === undefined) {
    return undefined;
  }

  const changed = changedFiles(status);
  const hashes = hashesOnDisk(changed);

  if (hashes === undefined) {
    return undefined;
  }

  return checkKey({
    command,
    env: process.env,
    files: withChanges(indexedFiles(index), changed, hashes),
    runtime: `${process.version} ${String(installTime())}`,
  });
};

const removeOldResults = () => {
  const byAge = readdirSync(resultsDir)
    .map((name) => path.join(resultsDir, name))
    .map((file) => ({ file, time: statSync(file).mtimeMs }))
    .toSorted((a, b) => b.time - a.time);

  for (const { file } of byAge.slice(MAX_RESULTS)) {
    rmSync(file, { force: true });
  }
};

const runCheck = async () => {
  const child = spawn(program, args, {
    cwd: root,
    env: process.stdout.isTTY
      ? { FORCE_COLOR: "1", ...process.env }
      : process.env,
    stdio: ["inherit", "pipe", "pipe"],
  });

  const output: Buffer[] = [];

  child.stdout.on("data", (chunk: Buffer) => {
    output.push(chunk);
    process.stdout.write(chunk);
  });

  child.stderr.on("data", (chunk: Buffer) => {
    output.push(chunk);
    process.stderr.write(chunk);
  });

  await once(child, "close");

  return { exitCode: child.exitCode ?? 128, output: Buffer.concat(output) };
};

process.stdout.on("error", () => {
  process.stdout.destroy();
});

const isCached = process.env.CI === undefined;
const key = isCached ? currentKey() : undefined;

mkdirSync(resultsDir, { recursive: true });

const saved =
  key === undefined || process.env.FRESH !== undefined
    ? undefined
    : resultsOf(readdirSync(resultsDir), key).at(0);

if (saved === undefined) {
  const { exitCode, output } = await runCheck();

  if (key !== undefined && canSave(exitCode, key, currentKey())) {
    for (const { name } of resultsOf(readdirSync(resultsDir), key)) {
      rmSync(path.join(resultsDir, name), { force: true });
    }

    writeFileSync(path.join(resultsDir, resultName(key, exitCode)), output);
    removeOldResults();
  }

  process.exitCode = exitCode;
} else {
  process.stdout.write(readFileSync(path.join(resultsDir, saved.name)));

  process.stderr.write(
    `\nNo file changed since this check ran, so this is its saved output (exit ${String(saved.exitCode)}). Full output: ${path.relative(root, path.join(resultsDir, saved.name))}. To run it again: FRESH=1 bun run <script>.\n`
  );

  process.exitCode = saved.exitCode;
}
