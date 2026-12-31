import {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { rm } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

import { mustRun, shell } from "./shell.ts";

const repoRoot = path.resolve(import.meta.dirname, "../..");

export const environment = path.join(repoRoot, "evals/environment");

const workspacesDir =
  process.env.EVAL_WORKSPACES ??
  path.join(homedir(), ".cache/agent-workspaces");

const HIDDEN_FROM_AGENT = ["evals"];

const COMMIT_IDENTITY = {
  GIT_AUTHOR_EMAIL: "maintainer@example.com",
  GIT_AUTHOR_NAME: "maintainer",
  GIT_COMMITTER_EMAIL: "maintainer@example.com",
  GIT_COMMITTER_NAME: "maintainer",
};

export interface Workspace {
  readonly dir: string;
  readonly home: string;
}

const git = async (cwd: string, ...args: string[]) =>
  await mustRun("git", args, {
    cwd,
    env: { ...process.env, ...COMMIT_IDENTITY },
  });

const CLONEFILE = `
import ctypes, os, sys
libc = ctypes.CDLL(None, use_errno=True)
if libc.clonefile(os.fsencode(sys.argv[1]), os.fsencode(sys.argv[2]), 0) != 0:
    sys.exit(os.strerror(ctypes.get_errno()))
`;

const cloneFolder = async (from: string, to: string) => {
  await (process.platform === "darwin"
    ? mustRun("python3", ["-c", CLONEFILE, from, to], { cwd: repoRoot })
    : mustRun("cp", ["--reflink=auto", "-R", from, to], { cwd: repoRoot }));
};

const changedFiles = async () => {
  const output = await git(
    repoRoot,
    "status",
    "--porcelain",
    "-z",
    "--no-renames",
    "--untracked-files=all",
    "--",
    ":!repos",
    ...HIDDEN_FROM_AGENT.map((folder) => `:!${folder}`)
  );

  return output
    .split("\0")
    .filter(Boolean)
    .map((entry) => entry.slice("XY ".length));
};

const copyWorkingTree = async (dir: string) => {
  for (const file of await changedFiles()) {
    const source = path.join(repoRoot, file);
    const target = path.join(dir, file);

    if (existsSync(source)) {
      mkdirSync(path.dirname(target), { recursive: true });
      cpSync(source, target, { verbatimSymlinks: true });
    } else {
      rmSync(target, { force: true });
    }
  }
};

const commitAll = async (dir: string, message: string) => {
  await git(dir, "add", "--all");
  const tree = await git(dir, "write-tree");
  const head = await git(dir, "rev-parse", "HEAD^{tree}");

  if (tree !== head) {
    const commit = await git(
      dir,
      "commit-tree",
      tree.trim(),
      "-p",
      "HEAD",
      "-m",
      message
    );

    await git(dir, "reset", "--quiet", "--soft", commit.trim());
  }
};

const forgetOtherRefs = async (dir: string) => {
  const configFile = path.join(dir, ".git/config");
  const config = readFileSync(configFile, "utf-8");
  await git(dir, "remote", "remove", "origin");
  writeFileSync(configFile, config);

  const branches = await git(dir, "branch", "--format=%(refname:short)");

  const others = branches
    .split("\n")
    .filter((name) => !["", "main"].includes(name));

  if (others.length > 0) {
    await git(dir, "branch", "--delete", "--force", ...others);
  }
};

const forgetEvals = async (dir: string) => {
  const commits = await git(
    dir,
    "log",
    "--reverse",
    "--format=%H",
    "--",
    ...HIDDEN_FROM_AGENT
  );

  const [first = ""] = commits.split("\n");

  if (first !== "") {
    await git(dir, "update-ref", "HEAD", `${first}^`);
    await git(dir, "reflog", "expire", "--expire=now", "--all");
  }
};

export const createTemplate = async (
  runId: string,
  ref: string | undefined
) => {
  const home = path.join(workspacesDir, runId, "template");
  const dir = path.join(home, "fe-monorepo");
  mkdirSync(home, { recursive: true });
  await git(
    repoRoot,
    "clone",
    "--quiet",
    "--local",
    "--no-checkout",
    "--no-tags",
    "--config",
    "core.checkStat=minimal",
    "--config",
    "core.trustctime=false",
    repoRoot,
    dir
  );
  await git(dir, "checkout", "--quiet", "-B", "main", ref ?? "HEAD");

  if (ref === undefined) {
    await copyWorkingTree(dir);
  }

  for (const folder of HIDDEN_FROM_AGENT) {
    rmSync(path.join(dir, folder), { force: true, recursive: true });
  }

  await forgetEvals(dir);
  await forgetOtherRefs(dir);
  await commitAll(dir, "chore(agents): update the agent docs and tools");

  for (const folder of [
    "node_modules",
    ...globSync("{apps,packages}/*/node_modules", { cwd: repoRoot }),
  ]) {
    await cloneFolder(path.join(repoRoot, folder), path.join(dir, folder));
  }

  rmSync(path.join(dir, "node_modules/.cache/checks"), {
    force: true,
    recursive: true,
  });
  await mustRun("bun", ["run", "prepare"], { cwd: dir });

  return dir;
};

export const createWorkspace = async (
  runId: string,
  name: string,
  template: string
): Promise<Workspace> => {
  const home = path.join(workspacesDir, runId, name);
  const dir = path.join(home, "fe-monorepo");
  mkdirSync(path.join(home, "tmp"), { recursive: true });
  mkdirSync(path.join(home, "gh"), { recursive: true });
  cpSync(path.join(environment, "bin"), path.join(home, "bin"), {
    recursive: true,
  });
  cpSync(path.join(environment, "github"), path.join(home, "github"), {
    recursive: true,
  });
  await cloneFolder(template, dir);

  return { dir, home };
};

export const forgetHistory = async (dir: string) => {
  await git(dir, "add", "--all");
  const tree = await git(dir, "write-tree");

  const commit = await git(
    dir,
    "commit-tree",
    tree.trim(),
    "-m",
    "chore: first commit"
  );

  await git(dir, "update-ref", "HEAD", commit.trim());

  await forgetOtherRefs(dir);

  for (const file of ["FETCH_HEAD", "ORIG_HEAD"]) {
    rmSync(path.join(dir, ".git", file), { force: true });
  }

  await git(dir, "reflog", "expire", "--expire=now", "--all");
};

export const finishSetup = async ({ dir, home }: Workspace) => {
  const origin = path.join(home, "origin.git");
  await commitAll(dir, "chore: prepare the next change");
  await git(home, "clone", "--quiet", "--bare", "--local", dir, origin);
  await git(dir, "remote", "set-url", "origin", origin);
  await git(dir, "fetch", "--quiet", "origin");
  writeFileSync(path.join(home, "gh/calls.jsonl"), "");

  const head = await git(dir, "rev-parse", "HEAD");

  return head.trim();
};

export const stopLeftovers = async ({ home }: Workspace) => {
  await shell("pkill", ["-KILL", "-f", `${home}/`], { cwd: repoRoot });
};

export const removeWorkspaces = async (runId: string, name = "") => {
  await rm(path.join(workspacesDir, runId, name), {
    force: true,
    recursive: true,
  });
};
