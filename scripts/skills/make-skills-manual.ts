#!/usr/bin/env bun
import { mkdirSync, writeFileSync } from "node:fs";

import { installedSkills, skillPath } from "./installed-skills.ts";
import {
  isManualSkill,
  withManualFrontmatter,
  withManualPolicy,
} from "./manual-skills-core.ts";

const manual = installedSkills().filter(({ name, source }) =>
  isManualSkill(name, source)
);

for (const { name, skill, codex } of manual) {
  mkdirSync(skillPath(name, "agents"), { recursive: true });
  writeFileSync(
    skillPath(name, "SKILL.md"),
    withManualFrontmatter(skill, name)
  );
  writeFileSync(skillPath(name, "agents/openai.yaml"), withManualPolicy(codex));
}

console.log(`skills:manual: ${String(manual.length)} Manual Skills`);
