import { describe, expect, it } from "vitest";

import { findBlockers, readSarif } from "./sarif-severity-gate-core.ts";
import type { SarifRun } from "./sarif-severity-gate-core.ts";

const rule = (severity: string) => ({
  id: "js/regex/missing-regexp-anchor",
  defaultConfiguration: { level: "warning" },
  properties: { "security-severity": severity },
});

const resultIn = (uri: string) => ({
  ruleId: "js/regex/missing-regexp-anchor",
  message: { text: "Missing anchor" },
  locations: [{ physicalLocation: { artifactLocation: { uri } } }],
});

const blockersOf = (run: SarifRun) => {
  const sarif = readSarif(JSON.stringify({ runs: [run] }));

  return sarif.ok ? findBlockers(sarif.value, 7) : sarif.error;
};

const toolOfCodeqlAction = (severity: string) => ({
  driver: {},
  extensions: [
    { name: "codeql/javascript-queries", rules: [rule(severity)] },
    { name: "codeql/javascript-all" },
  ],
});

const blocker = {
  ruleId: "js/regex/missing-regexp-anchor",
  severity: 7.8,
  message: "Missing anchor",
  file: "src/a.ts",
};

describe("findBlockers", () => {
  it("should block a high finding whose rule is in a tool extension", () => {
    const blockers = blockersOf({
      tool: toolOfCodeqlAction("7.8"),
      results: [resultIn("src/a.ts")],
    });

    expect(blockers).toStrictEqual([blocker]);
  });

  it("should block a high finding whose rule is in the tool driver", () => {
    const tool = { driver: { rules: [rule("7.8")] } };

    const blockers = blockersOf({ tool, results: [resultIn("src/a.ts")] });

    expect(blockers).toStrictEqual([blocker]);
  });

  it("should allow a finding below the minimum severity", () => {
    const blockers = blockersOf({
      tool: toolOfCodeqlAction("6.9"),
      results: [resultIn("src/a.ts")],
    });

    expect(blockers).toStrictEqual([]);
  });

  it("should block a finding of level error that has no severity", () => {
    const blockers = blockersOf({
      tool: {},
      results: [{ ruleId: "x", level: "error" }],
    });

    expect(blockers).toStrictEqual([
      { ruleId: "x", severity: undefined, message: "", file: undefined },
    ]);
  });

  it.each(["", "not-a-number"])(
    "should fall back to level error when security-severity is invalid: %j",
    (badScore) => {
      const blockers = blockersOf({
        tool: {},
        results: [
          {
            ruleId: "x",
            level: "error",
            properties: { "security-severity": badScore },
          },
        ],
      });

      expect(blockers).toStrictEqual([
        { ruleId: "x", severity: undefined, message: "", file: undefined },
      ]);
    }
  );

  it("should ignore a finding in the vendored source", () => {
    const blockers = blockersOf({
      tool: toolOfCodeqlAction("9.8"),
      results: [resultIn("repos/effect/a.ts")],
    });

    expect(blockers).toStrictEqual([]);
  });
});

describe("readSarif", () => {
  it.each(["{", "[]", '{"version":"2.1.0"}'])(
    "should refuse text that is not a SARIF log: %s",
    (text) => {
      const sarif = readSarif(text);

      expect(sarif.ok).toBe(false);
    }
  );
});
