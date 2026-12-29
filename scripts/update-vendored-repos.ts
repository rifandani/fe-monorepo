#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { packageManifests } from "./vendored/package-manifests.ts";

interface VendoredRepo {
  url: string;
  branch: string;
}

const REPOS = {
  effect: { url: "https://github.com/Effect-TS/effect.git", branch: "main" },
  xstate: { url: "https://github.com/statelyai/xstate.git", branch: "next" },
} satisfies Record<string, VendoredRepo>;

type RepoName = keyof typeof REPOS;

interface GitOptions {
  readonly index?: string;
  readonly input?: string;
}

const REPO_ROOT = path.resolve(import.meta.dirname, "..");

const fail: (message: string) => never = (message) => {
  console.error(`repos:update: ${message}`);
  process.exit(1);
};

const git = (
  args: readonly string[],
  { index, input }: GitOptions = {}
): string => {
  const { status, stderr, stdout } = spawnSync("git", args, {
    cwd: REPO_ROOT,
    encoding: "utf-8",
    env:
      index === undefined
        ? process.env
        : { ...process.env, GIT_INDEX_FILE: index },
    input,
    maxBuffer: 64 * 1024 * 1024,
  });

  if (status !== 0) {
    throw new Error(`git ${args.join(" ")} failed\n${stderr}`);
  }

  return stdout.trim();
};

const resolveUpstream = ({ url, branch }: VendoredRepo): string => {
  const line = git(["ls-remote", url, `refs/heads/${branch}`]);
  const hash = line.split(/\s+/u)[0] ?? "";

  if (!/^[0-9a-f]{40}$/u.test(hash)) {
    throw new Error(`cannot resolve ${branch} on ${url}`);
  }

  return hash;
};

const treeWithUpstream = (prefix: string, target: string): string => {
  const folder = mkdtempSync(path.join(tmpdir(), "repos-update-"));
  const index = path.join(folder, "index");

  try {
    git(["read-tree", "HEAD"], { index });
    git(["rm", "-r", "-q", "--cached", "--ignore-unmatch", "--", prefix], {
      index,
    });
    git(["read-tree", `--prefix=${prefix}/`, target], { index });

    const files = git(["ls-files", "-z", "--", prefix], { index }).split("\0");

    git(["update-index", "--force-remove", "-z", "--stdin"], {
      index,
      input: packageManifests(files).join("\0"),
    });

    return git(["write-tree"], { index });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
};

const updateRepo = (name: RepoName): void => {
  const repo = REPOS[name];
  const prefix = `repos/${name}`;

  if (git(["status", "--porcelain"]) !== "") {
    throw new Error(
      "the working tree is not clean. Commit or stash your changes first."
    );
  }

  const target = resolveUpstream(repo);
  const shortHash = target.slice(0, 10);

  console.log(`${prefix}: fetching ${repo.branch} (${shortHash})`);
  git(["fetch", "-q", "--no-tags", repo.url, target]);

  const tree = treeWithUpstream(prefix, target);

  if (tree === git(["rev-parse", "HEAD^{tree}"])) {
    console.log(`${prefix}: already at ${shortHash}`);

    return;
  }

  const commit = git([
    "commit-tree",
    tree,
    "-p",
    "HEAD",
    "-m",
    `chore(repos): update ${prefix} to ${shortHash}`,
    "-m",
    `Upstream: ${repo.url} ${target}`,
  ]);

  git(["merge", "-q", "--ff-only", commit]);
  console.log(`${prefix}: updated to ${shortHash}`);
};

const isRepoName = (value: string): value is RepoName =>
  Object.hasOwn(REPOS, value);

const args = process.argv.slice(2);
const unknown = args.filter((arg) => !isRepoName(arg));

if (unknown.length > 0) {
  fail(
    `unknown repository: ${unknown.join(", ")}. ` +
      `Known: ${Object.keys(REPOS).join(", ")}`
  );
}

const names = args.length > 0 ? args : Object.keys(REPOS);

try {
  for (const name of names.filter(isRepoName)) {
    updateRepo(name);
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
