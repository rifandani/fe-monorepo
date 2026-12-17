import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { Schema } from "effect";

const repoRoot = path.resolve(import.meta.dirname, "../..");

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

const readIfPresent = (file: string) =>
  existsSync(file) ? readFileSync(file, "utf-8") : "";

export const skillPath = (name: string, file: string) =>
  path.join(repoRoot, ".agents/skills", name, file);

export const lockedSkills = (): Map<string, string> => {
  const lock = decodeLock(
    readFileSync(path.join(repoRoot, "skills-lock.json"), "utf-8")
  );

  return new Map(
    Object.entries(lock.skills).map(([name, { source }]) => [name, source])
  );
};

export const installedSkills = () =>
  [...lockedSkills()].flatMap(([name, source]) => {
    const skill = readIfPresent(skillPath(name, "SKILL.md"));
    const codex = readIfPresent(skillPath(name, "agents/openai.yaml"));

    return skill === "" ? [] : [{ name, source, skill, codex }];
  });
