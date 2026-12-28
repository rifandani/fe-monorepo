import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import {
  canSave,
  changedFiles,
  checkKey,
  indexedFiles,
  resultName,
  resultsOf,
  withChanges,
} from "./run-once-core.ts";
import type { CheckInput } from "./run-once-core.ts";

const input = (change: Partial<CheckInput> = {}): CheckInput => ({
  command: ["vitest", "run"],
  env: {},
  files: new Map([
    ["a.ts", "1"],
    ["b.ts", "2"],
  ]),
  runtime: "v26",
  ...change,
});

describe("git output", () => {
  it("should read the hash and the path of each file in the index", () => {
    const files = indexedFiles(
      "100644 ab12 0\ta.ts\u0000100644 cd34 0\tdocs/a file.md\u0000"
    );

    expect([...files]).toStrictEqual([
      ["a.ts", "ab12"],
      ["docs/a file.md", "cd34"],
    ]);
  });

  it("should read each changed path of the status", () => {
    const files = changedFiles(" M a.ts\u0000?? docs/a file.md\u0000");

    expect(files).toStrictEqual(["a.ts", "docs/a file.md"]);
  });

  it("should use the hash on disk, add a new file and drop a deleted file", () => {
    const files = withChanges(
      new Map([
        ["changed.ts", "old"],
        ["deleted.ts", "1"],
        ["same.ts", "2"],
      ]),
      ["changed.ts", "deleted.ts", "new.ts"],
      new Map([
        ["changed.ts", "now"],
        ["new.ts", "3"],
      ])
    );

    expect([...files]).toStrictEqual([
      ["changed.ts", "now"],
      ["same.ts", "2"],
      ["new.ts", "3"],
    ]);
  });
});

describe(checkKey, () => {
  test.prop([
    fc.uniqueArray(fc.tuple(fc.string(), fc.string()), {
      selector: ([file]) => file,
    }),
  ])("should not depend on the order of the files", (entries) => {
    const key = checkKey(input({ files: new Map(entries) }));

    expect(checkKey(input({ files: new Map(entries.toReversed()) }))).toBe(key);
  });

  it.each<[string, Partial<CheckInput>]>([
    ["the content of a file", { files: new Map([["a.ts", "9"]]) }],
    ["an argument", { command: ["vitest", "run", "a.ts"] }],
    ["the seed", { env: { FC_SEED: "5" } }],
    ["the sandbox", { env: { SANDBOX_RUNTIME: "1" } }],
    ["the install", { runtime: "v27" }],
  ])("should change with %s", (_name, change) => {
    const key = checkKey(input(change));

    expect(key).not.toBe(checkKey(input()));
  });

  it("should ignore a variable that no check reads", () => {
    const key = checkKey(input({ env: { TERM: "xterm" } }));

    expect(key).toBe(checkKey(input()));
  });
});

describe("saved results", () => {
  const key = checkKey(input());

  it("should find the exit code of the same key only", () => {
    const other = checkKey(input({ runtime: "other" }));

    const results = resultsOf(
      [".DS_Store", resultName(other, 0), resultName(key, 2)],
      key
    );

    expect(results).toStrictEqual([{ exitCode: 2, name: resultName(key, 2) }]);
  });

  it.each([
    ["a pass", 0, key, true],
    ["a failure", 1, key, true],
    ["a killed check", 137, key, false],
    ["a check during which a file changed", 0, "other", false],
    ["a check with no key at the end", 0, undefined, false],
  ])("should decide if it saves %s", (_name, exitCode, after, expected) => {
    expect(canSave(exitCode, key, after)).toBe(expected);
  });
});
