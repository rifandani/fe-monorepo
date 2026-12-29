import { existsSync } from "node:fs";
import path from "node:path";
import { text } from "node:stream/consumers";

import { answerHook } from "./hook-answer.ts";

const installedHook = path.resolve(
  import.meta.dirname,
  "../../.husky/_/pre-commit"
);

const answer = answerHook(await text(process.stdin), existsSync(installedHook));

process.stdout.write(answer.stdout);

process.stderr.write(answer.stderr);

process.exitCode = answer.exitCode;
