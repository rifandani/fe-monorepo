import { cpSync, globSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { Predicate } from "effect";

import type { EvalCase } from "./lib/case.ts";
import { isInstructed, runClaude } from "./lib/claude.ts";
import type { Grade } from "./lib/gates.ts";
import { gradeHabits } from "./lib/habits.ts";
import { printReport } from "./lib/report.ts";
import type { RunResult } from "./lib/report.ts";
import { mustRun } from "./lib/shell.ts";
import { readTranscript } from "./lib/transcript.ts";
import {
  finishSetup,
  stopLeftovers,
  forgetHistory,
  createTemplate,
  createWorkspace,
  removeWorkspaces,
} from "./lib/workspace.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    effort: { default: "medium", type: "string" },
    holdout: { default: false, type: "boolean" },
    jobs: { default: "3", type: "string" },
    keep: { default: false, type: "boolean" },
    "max-usage": { default: "0.8", type: "string" },
    minutes: { default: "20", type: "string" },
    model: { default: "opus", type: "string" },
    name: { default: "run", type: "string" },
    ref: { type: "string" },
    repeat: { default: "1", type: "string" },
  },
});

const isCaseModule = (
  module: unknown
): module is { readonly default: EvalCase } =>
  Predicate.hasProperty(module, "default") &&
  Predicate.hasProperty(module.default, "grade");

const loadCase = async (file: string) => {
  const module: unknown = await import(path.join(import.meta.dirname, file));

  if (!isCaseModule(module)) {
    throw new Error(`${file} has no default export from defineCase.`);
  }

  return module.default;
};

const evalsDir = import.meta.dirname;
const runId = `${new Date().toISOString().slice(0, 16).replaceAll(/[-:]/gu, "")}-${values.name}`;
const resultsDir = path.join(evalsDir, "results", runId);

const loadCases = async () => {
  const files = globSync("cases/*.ts", { cwd: evalsDir }).toSorted();
  const cases = await Promise.all(files.map(loadCase));
  const ids = new Set(positionals);

  return ids.size === 0
    ? cases.filter(({ isHoldout = false }) => isHoldout === values.holdout)
    : cases.filter(({ id }) => ids.has(id));
};

let usage = 0;

const removals: Promise<void>[] = [];

const runOne = async (
  evalCase: EvalCase,
  attempt: number,
  template: string
): Promise<RunResult> => {
  const name = `${evalCase.id}-${String(attempt)}`;
  const outDir = path.join(resultsDir, name);
  mkdirSync(outDir, { recursive: true });

  const workspace = await createWorkspace(runId, name, template);

  if (evalCase.setup !== undefined) {
    await evalCase.setup(workspace.dir);
    await forgetHistory(workspace.dir);
  }

  const base = await finishSetup(workspace);
  const transcriptFile = path.join(outDir, "transcript.jsonl");

  const run = await runClaude(workspace, {
    effort: values.effort,
    model: values.model,
    prompt: evalCase.prompt,
    timeoutMs: Number(values.minutes) * 60_000,
    transcript: transcriptFile,
  });

  await stopLeftovers(workspace);

  const transcript = readTranscript(transcriptFile);
  usage = Math.max(usage, transcript.usage);
  writeFileSync(path.join(outDir, "stderr.txt"), run.output);

  if (!isInstructed(path.join(workspace.home, "debug.txt"))) {
    throw new Error(`${name}: Claude Code did not load AGENTS.md`);
  }

  cpSync(
    path.join(workspace.home, "gh/calls.jsonl"),
    path.join(outDir, "gh-calls.jsonl")
  );
  await mustRun("git", ["add", "--all", "--intent-to-add"], {
    cwd: workspace.dir,
  });
  writeFileSync(
    path.join(outDir, "change.patch"),
    await mustRun("git", ["diff", base], { cwd: workspace.dir })
  );
  writeFileSync(path.join(outDir, "answer.md"), transcript.answer);

  const grades: Grade[] = transcript.isComplete
    ? [
        ...(await evalCase.grade({ ...workspace, base, transcript })),
        ...gradeHabits(transcript),
      ]
    : [];

  const result: RunResult = {
    attempt,
    costUsd: transcript.costUsd,
    grades,
    id: evalCase.id,
    isComplete: transcript.isComplete,
    turns: transcript.turns,
  };

  writeFileSync(
    path.join(outDir, "result.json"),
    JSON.stringify(result, null, 2)
  );

  await stopLeftovers(workspace);

  if (!values.keep) {
    removals.push(removeWorkspaces(runId, name));
  }

  const failed = grades.filter(({ isPass }) => !isPass);
  console.log(
    `${name}: ${String(grades.length - failed.length)}/${String(grades.length)} $${transcript.costUsd.toFixed(2)} turns=${String(transcript.turns)} usage=${usage.toFixed(2)} ${transcript.isComplete ? failed.map((grade) => grade.name).join(", ") : "INCOMPLETE"}`
  );

  return result;
};

const cases = await loadCases();

mkdirSync(resultsDir, { recursive: true });

const template = await createTemplate(runId, values.ref);

const queue = Array.from({ length: Number(values.repeat) }, (_, index) =>
  cases.map((evalCase) => ({ attempt: index + 1, evalCase }))
).flat();

const results: RunResult[] = [];

const work = async () => {
  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    if (usage >= Number(values["max-usage"])) {
      console.log(`${next.evalCase.id}: skipped, usage limit reached`);
      continue;
    }

    try {
      results.push(await runOne(next.evalCase, next.attempt, template));
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    }
  }
};

await Promise.all(Array.from({ length: Number(values.jobs) }, work));

writeFileSync(
  path.join(resultsDir, "summary.json"),
  JSON.stringify({ options: values, results }, null, 2)
);

printReport(results);

if (!values.keep) {
  await Promise.all(removals);
  await removeWorkspaces(runId);
}
