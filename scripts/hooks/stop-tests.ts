import { readHookPayload } from "./hook-payload.ts";

const MAX_LINES = 50;

const TEXT_FILE = /\.mdx?$/u;

interface TestRun {
  readonly ok: boolean;
  readonly output: string;
}

export const stopReason = (
  raw: string,
  dirtyFiles: () => readonly string[],
  runTests: () => TestRun
): string | undefined => {
  const isSecondStop = readHookPayload(raw).stop_hook_active;

  if (isSecondStop || dirtyFiles().every((file) => TEXT_FILE.test(file))) {
    return undefined;
  }

  const { ok, output } = runTests();

  if (ok) {
    return undefined;
  }

  const end = output.trimEnd().split("\n").slice(-MAX_LINES).join("\n");

  return `Tests fail with the files that are not committed. Correct them if your change is the cause. If not, tell the user.\n${end}\n`;
};
