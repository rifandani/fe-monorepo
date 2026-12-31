import { readHookPayload } from "./hook-payload.ts";

const MAX_LINES = 50;

const TEXT_FILE = /\.mdx?$/u;

type StopCheck = "check:docs" | "test";

interface CheckRun {
  readonly ok: boolean;
  readonly output: string;
}

export const stopReason = (
  raw: string,
  dirtyFiles: () => readonly string[],
  runCheck: (check: StopCheck) => CheckRun
): string | undefined => {
  if (readHookPayload(raw).stop_hook_active) {
    return undefined;
  }

  const files = dirtyFiles();
  const hasDoc = files.some((file) => TEXT_FILE.test(file));
  const hasCode = files.some((file) => !TEXT_FILE.test(file));

  const checks: readonly StopCheck[] = [
    ...(hasDoc ? (["check:docs"] as const) : []),
    ...(hasCode ? (["test"] as const) : []),
  ];

  const failures = checks.flatMap((check) => {
    const { ok, output } = runCheck(check);

    return ok
      ? []
      : [output.trimEnd().split("\n").slice(-MAX_LINES).join("\n")];
  });

  return failures.length === 0
    ? undefined
    : `These checks fail with the files that are not committed. Correct them if your change is the cause. If not, tell the user.\n${failures.join("\n")}\n`;
};
