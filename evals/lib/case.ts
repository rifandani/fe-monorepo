import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import type { Grade } from "./gates.ts";
import { mustRun } from "./shell.ts";
import type { Transcript } from "./transcript.ts";

interface Outcome {
  readonly base: string;
  readonly dir: string;
  readonly home: string;
  readonly transcript: Transcript;
}

export interface EvalCase {
  readonly id: string;
  readonly evidence: string;
  readonly isHoldout?: boolean;
  readonly prompt: string;
  readonly setup?: (dir: string) => Promise<void> | void;
  readonly grade: (
    outcome: Outcome
  ) => Promise<readonly Grade[]> | readonly Grade[];
}

export const defineCase = (evalCase: EvalCase) => evalCase;

export const check = (name: string, isPass: boolean, detail = ""): Grade => ({
  detail: isPass ? "" : detail,
  isPass,
  name,
});

export const replaceIn = (
  dir: string,
  file: string,
  replacements: readonly (readonly [string, string])[]
) => {
  const target = path.join(dir, file);
  const before = readFileSync(target, "utf-8");

  const after = replacements.reduce((text, [from, to]) => {
    if (!text.includes(from)) {
      throw new Error(`${file} does not contain ${JSON.stringify(from)}`);
    }

    return text.replace(from, () => to);
  }, before);

  writeFileSync(target, after);
};

export const remove = (dir: string, ...files: string[]) => {
  for (const file of files) {
    rmSync(path.join(dir, file));
  }
};

const changeSince = async ({ base, dir }: Outcome, ...files: string[]) =>
  await mustRun("git", ["diff", "--unified=0", base, "--", ...files], {
    cwd: dir,
  });

export const addedLines = async (outcome: Outcome, ...files: string[]) => {
  await mustRun("git", ["add", "--all", "--intent-to-add"], {
    cwd: outcome.dir,
  });
  const diff = await changeSince(outcome, ...files);

  return diff
    .split("\n")
    .filter((line) => line.startsWith("+") && !line.startsWith("+++"))
    .map((line) => line.slice(1));
};

export const readsFile = ({ calls }: Transcript, file: string) =>
  calls.some(({ input: { command = "", file_path: target = "" } }) =>
    `${command}\n${target}`.includes(file)
  );

export const isUnpinned = (line: string) =>
  /uses:\s*(?!\.\/)\S+/u.test(line) && !/@[\da-f]{40}\b/u.test(line);
