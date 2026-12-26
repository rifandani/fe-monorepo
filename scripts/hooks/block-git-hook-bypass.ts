import { existsSync } from "node:fs";
import path from "node:path";
import { text } from "node:stream/consumers";

import { mentionsCommit, MISSING_INSTALL_REASON } from "./git-hook-policy.ts";

const root = path.resolve(import.meta.dirname, "../..");
const raw = await text(process.stdin);

if (existsSync(path.join(root, "node_modules/effect"))) {
  const { answerHook } = await import("./hook-answer.ts");
  const answer = answerHook(raw);

  process.stdout.write(answer.stdout);

  process.stderr.write(answer.stderr);

  process.exitCode = answer.exitCode;
} else if (mentionsCommit(raw)) {
  process.stderr.write(`${MISSING_INSTALL_REASON}\n`);

  process.exitCode = 2;
} else {
  process.stdout.write("{}\n");
}
