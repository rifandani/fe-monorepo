#!/usr/bin/env bun
import { spawnSync } from "node:child_process";
import {
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  readlinkSync,
} from "node:fs";
import path from "node:path";

import { Schema } from "effect";

import {
  checkMarkdown,
  checkSkillLayout,
  isCheckedDoc,
} from "./check-docs-core.ts";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const fromRoot = (repoPath: string) => path.resolve(repoRoot, repoPath);

const listed = spawnSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "*.md"],
  { cwd: repoRoot, encoding: "utf-8" }
);

if (listed.status !== 0) {
  console.error(`::error::git ls-files failed: ${listed.stderr}`);
  process.exit(1);
}

const docs = listed.stdout
  .split("\n")
  .filter(Boolean)
  .filter((file) => isCheckedDoc(file) || file === "AGENTS.md");

const docProblems = docs.flatMap((file) =>
  checkMarkdown(file, readFileSync(fromRoot(file), "utf-8"), (repoPath) =>
    existsSync(fromRoot(repoPath))
  )
);

const directories = (dir: string) =>
  existsSync(fromRoot(dir))
    ? readdirSync(fromRoot(dir), { withFileTypes: true })
        .filter((entry) => !entry.name.startsWith("."))
        .map((entry) => entry.name)
    : [];

const claudeSkillLinks = new Map(
  directories(".claude/skills").map((name) => {
    const full = fromRoot(`.claude/skills/${name}`);

    return [
      name,
      lstatSync(full).isSymbolicLink() ? readlinkSync(full) : undefined,
    ] as const;
  })
);

const decodeLock = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      skills: Schema.Record(
        Schema.String,
        Schema.Struct({ source: Schema.String })
      ),
    })
  )
);

const lock = decodeLock(readFileSync(fromRoot("skills-lock.json"), "utf-8"));

const skillProblems = checkSkillLayout({
  agentsSkills: directories(".agents/skills").filter((name) =>
    existsSync(fromRoot(`.agents/skills/${name}/SKILL.md`))
  ),
  lockedSkills: Object.keys(lock.skills),
  claudeSkillLinks,
});

for (const problem of docProblems) {
  console.error(
    `::error file=${problem.file},line=${problem.line}::${problem.message}`
  );
}

for (const problem of skillProblems) {
  console.error(`::error::${problem}`);
}

const total = docProblems.length + skillProblems.length;

console.log(
  `check:docs — ${docs.length} docs, ${claudeSkillLinks.size} skill links, ${total} problems`
);

process.exit(total === 0 ? 0 : 1);
