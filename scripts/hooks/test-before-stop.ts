import { spawnSync } from "node:child_process";
import path from "node:path";
import { text } from "node:stream/consumers";

import { dirtyFiles } from "./dirty-files.ts";
import { stopReason } from "./stop-tests.ts";

const BLOCKING_EXIT_CODE = 2;

const root = path.resolve(import.meta.dirname, "../..");

const reason = stopReason(
  await text(process.stdin),
  () => dirtyFiles(root),
  () => {
    const { error, status, stderr, stdout } = spawnSync(
      "bun",
      ["run", "test", "--since-last-run"],
      { cwd: root, encoding: "utf-8", maxBuffer: 64 * 1024 * 1024 }
    );

    return {
      ok: status === 0,
      output: error === undefined ? `${stderr}${stdout}` : error.message,
    };
  }
);

if (reason !== undefined) {
  process.stderr.write(reason);

  process.exitCode = BLOCKING_EXIT_CODE;
}
