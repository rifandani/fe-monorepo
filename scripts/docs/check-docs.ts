#!/usr/bin/env bun
import { spawnSync } from "node:child_process";
import {
  existsSync,
  globSync,
  lstatSync,
  readdirSync,
  readFileSync,
  readlinkSync,
} from "node:fs";
import path from "node:path";

import { Schema } from "effect";

import { installedSkills, lockedSkills } from "../skills/installed-skills.ts";
import { checkManualSkills } from "../skills/manual-skills-core.ts";
import {
  checkLength,
  checkMarkdown,
  checkSkillLayout,
  isCheckedDoc,
} from "./check-docs-core.ts";
import { checkScriptNames } from "./check-script-names.ts";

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

const lockedSources = lockedSkills();
const markdown = listed.stdout.split("\n").filter(Boolean);
const docs = markdown.filter(isCheckedDoc);

const ownSkillDocs = markdown.filter((file) => {
  const [agents, skills, name = ""] = file.split("/");

  return (
    agents === ".agents" && skills === "skills" && !lockedSources.has(name)
  );
});

const decodePackage = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      name: Schema.String,
      scripts: Schema.optional(Schema.Record(Schema.String, Schema.String)),
    })
  )
);

const packages = [
  "",
  ...globSync("{apps,packages}/*", { cwd: repoRoot }),
].flatMap((dir) => {
  const manifest = fromRoot(path.join(dir, "package.json"));

  if (!existsSync(manifest)) {
    return [];
  }

  const { name, scripts = {} } = decodePackage(readFileSync(manifest, "utf-8"));

  return [{ dir, name, scripts }];
});

const scriptProblems = [...docs, ...ownSkillDocs].flatMap((file) =>
  checkScriptNames(file, readFileSync(fromRoot(file), "utf-8"), packages)
);

const docProblems = docs.flatMap((file) => {
  const content = readFileSync(fromRoot(file), "utf-8");

  return [
    ...checkLength(file, content),
    ...checkMarkdown(file, content, (repoPath) =>
      existsSync(fromRoot(repoPath))
    ),
  ];
});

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

const layoutProblems = checkSkillLayout({
  agentsSkills: directories(".agents/skills").filter((name) =>
    existsSync(fromRoot(`.agents/skills/${name}/SKILL.md`))
  ),
  lockedSkills: [...lockedSources.keys()],
  claudeSkillLinks,
});

const skillProblems = [
  ...layoutProblems,
  ...checkManualSkills(installedSkills()),
];

for (const problem of [...docProblems, ...scriptProblems]) {
  console.error(
    `::error file=${problem.file},line=${problem.line}::${problem.message}`
  );
}

for (const problem of skillProblems) {
  console.error(`::error::${problem}`);
}

const total = docProblems.length + scriptProblems.length + skillProblems.length;

console.log(
  `check:docs — ${docs.length} docs, ${claudeSkillLinks.size} skill links, ${total} problems`
);

process.exit(total === 0 ? 0 : 1);
