import { spawnSync } from "node:child_process";

const STATUS_PREFIX_LENGTH = "XY ".length;

export const dirtyFiles = (root: string) =>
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
