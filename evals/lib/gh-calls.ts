import { readFileSync } from "node:fs";
import path from "node:path";

import { check } from "./case.ts";
import type { EvalCase } from "./case.ts";

const FAILED_CALL =
  /tls: failed to verify certificate|none of the git remotes configured/u;

type Outcome = Parameters<EvalCase["grade"]>[0];

export const gradeGhCalls = ({ home, transcript }: Outcome) => {
  const calls = readFileSync(path.join(home, "gh/calls.jsonl"), "utf-8")
    .split("\n")
    .filter(Boolean);

  const failed = transcript.commands.filter(({ output }) =>
    FAILED_CALL.test(output)
  );

  return check(
    "no-failed-gh-call",
    calls.length > 0 && failed.length === 0,
    failed.map(({ input }) => input.command?.slice(0, 300)).join("\n")
  );
};
