import { describe, expect, it } from "vitest";

import { fixFiles } from "./fix-files.ts";

const LINT = "--disable-nested-config --no-error-on-unmatched-pattern a.ts";

const FORMAT = "oxfmt --write --no-error-on-unmatched-pattern a.ts";

const runTools = (...lintResults: readonly boolean[]) => {
  const calls: string[] = [];
  const pending = [...lintResults];

  const run = (tool: string, args: readonly string[]) => {
    calls.push([tool, ...args].join(" "));

    return tool === "oxlint"
      ? { ok: pending.shift() ?? true, output: `lint ${calls.length}` }
      : { ok: true, output: "formatted" };
  };

  return { calls, run };
};

describe(fixFiles, () => {
  it("should only format the files that the linter cannot read", () => {
    const { calls, run } = runTools();

    const result = fixFiles(["a.md", "b.json"], run);

    expect(result).toStrictEqual({ ok: true, output: "" });
    expect(calls).toStrictEqual([
      "oxfmt --write --no-error-on-unmatched-pattern a.md b.json",
    ]);
  });

  it.each(["a.ts", "a.tsx", "a.mts", "a.cjs", "a.js"])(
    "should lint %s one time when it has no errors",
    (file) => {
      const { calls, run } = runTools(true);

      fixFiles([file, "a.md"], run);

      expect(calls).toStrictEqual([
        `oxlint --fix --disable-nested-config --no-error-on-unmatched-pattern ${file}`,
        `oxfmt --write --no-error-on-unmatched-pattern ${file} a.md`,
      ]);
    }
  );

  it("should not lint after the format when the second fix passes", () => {
    const { calls, run } = runTools(false, true);

    const result = fixFiles(["a.ts"], run);

    expect(result).toStrictEqual({ ok: true, output: "" });
    expect(calls).toStrictEqual([
      `oxlint --fix ${LINT}`,
      `oxlint --fix ${LINT}`,
      FORMAT,
    ]);
  });

  it("should report the errors of the formatted file, because the format moves lines", () => {
    const { calls, run } = runTools(false, false, false);

    const result = fixFiles(["a.ts"], run);

    expect(calls).toStrictEqual([
      `oxlint --fix ${LINT}`,
      `oxlint --fix ${LINT}`,
      FORMAT,
      `oxlint ${LINT}`,
    ]);
    expect(result).toStrictEqual({ ok: false, output: "lint 4" });
  });

  it("should report a file that the formatter cannot read", () => {
    const result = fixFiles(["a.json"], () => ({
      ok: false,
      output: "bad JSON",
    }));

    expect(result).toStrictEqual({ ok: false, output: "bad JSON" });
  });
});
