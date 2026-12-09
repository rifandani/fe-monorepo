import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import { judgeRun, planChecks, readExpectation } from "./check-spec-core.ts";
import type { SpecCheck } from "./check-spec-core.ts";

const SESSION = "packages/core/src/lib/session";

const passCheck: SpecCheck = {
  spec: `${SESSION}/SessionRefresh.tla`,
  config: `${SESSION}/SessionRefresh.cfg`,
  kind: "pass",
};

const brokenCheck: SpecCheck = {
  spec: `${SESSION}/SessionRefresh.tla`,
  config: `${SESSION}/SessionRefresh.no-lock.broken.cfg`,
  kind: "broken",
};

const everystateResultArb = fc.constantFrom(
  { status: "ok", exitCode: 0 },
  { status: "assume", exitCode: 10 },
  { status: "deadlock", exitCode: 11 },
  { status: "invariant", exitCode: 12 },
  { status: "liveness", exitCode: 13 }
);

const offsetArb = fc.oneof(fc.integer({ min: 1 }), fc.integer({ max: -1 }));

const wrongExitArb = fc
  .tuple(everystateResultArb, offsetArb)
  .map(([{ status, exitCode }, offset]) => ({
    status,
    exitCode: exitCode + offset,
  }));

describe("planChecks", () => {
  it("should check the config of a Design Spec and each of its Broken Configs", () => {
    const files = [
      `${SESSION}/SessionRefresh.tla`,
      `${SESSION}/SessionRefresh.cfg`,
      `${SESSION}/SessionRefresh.no-lock.broken.cfg`,
      `${SESSION}/session-machine.ts`,
    ];

    const plan = planChecks(files);

    expect(plan).toStrictEqual({
      checks: [
        {
          spec: `${SESSION}/SessionRefresh.tla`,
          config: `${SESSION}/SessionRefresh.cfg`,
          kind: "pass",
        },
        {
          spec: `${SESSION}/SessionRefresh.tla`,
          config: `${SESSION}/SessionRefresh.no-lock.broken.cfg`,
          kind: "broken",
        },
      ],
      problems: [],
    });
  });

  it("should check a second Design Spec with no change", () => {
    const files = [
      "packages/core/src/lib/queue/Queue.tla",
      "packages/core/src/lib/queue/Queue.cfg",
      `${SESSION}/SessionRefresh.tla`,
      `${SESSION}/SessionRefresh.cfg`,
    ];

    const plan = planChecks(files);

    expect(plan.checks.map((check) => check.config)).toStrictEqual([
      "packages/core/src/lib/queue/Queue.cfg",
      `${SESSION}/SessionRefresh.cfg`,
    ]);
  });

  it("should not take a Broken Config of another Design Spec", () => {
    const files = [
      `${SESSION}/SessionRefresh.tla`,
      `${SESSION}/SessionRefresh.cfg`,
      `${SESSION}/SessionRefreshes.no-lock.broken.cfg`,
      `${SESSION}/other/SessionRefresh.no-lock.broken.cfg`,
    ];

    const plan = planChecks(files);

    expect(plan.problems).toStrictEqual([
      `${SESSION}/SessionRefreshes.no-lock.broken.cfg has no Design Spec ${SESSION}/SessionRefreshes.tla`,
      `${SESSION}/other/SessionRefresh.no-lock.broken.cfg has no Design Spec ${SESSION}/other/SessionRefresh.tla`,
    ]);
  });

  it("should not run the conformance config that the Model Test reads", () => {
    const files = [
      `${SESSION}/SessionRefresh.tla`,
      `${SESSION}/SessionRefresh.cfg`,
      `${SESSION}/SessionRefresh.conform.cfg`,
    ];

    const plan = planChecks(files);

    expect(plan).toStrictEqual({ checks: [passCheck], problems: [] });
  });

  it("should report a Design Spec that has no config", () => {
    const files = [`${SESSION}/SessionRefresh.tla`];

    const plan = planChecks(files);

    expect(plan.problems).toStrictEqual([
      `${SESSION}/SessionRefresh.tla has no config ${SESSION}/SessionRefresh.cfg`,
    ]);
  });

  it("should skip specs in hidden folders and vendored repositories", () => {
    const files = [
      ".claude/skills/formal-verification/example/Charge.tla",
      "repos/xstate/Charge.tla",
      "node_modules/everystate/Charge.tla",
    ];

    const plan = planChecks(files);

    expect(plan).toStrictEqual({ checks: [], problems: [] });
  });
});

describe("readExpectation", () => {
  it("should read the property that a Broken Config must break", () => {
    const config =
      "\\* Broken Config: no lock.\n\\* expect: OneRequestPerToken\nSPECIFICATION Spec\n";

    const expected = readExpectation(config);

    expect(expected).toBe("OneRequestPerToken");
  });

  it("should give nothing when the config names no property", () => {
    const config = "SPECIFICATION Spec\nINVARIANT TypeOK\n";

    const expected = readExpectation(config);

    expect(expected).toBeUndefined();
  });
});

describe("judgeRun", () => {
  it("should pass a config whose Spec Check finds nothing", () => {
    const run = {
      exitCode: 0,
      stdout: `Model checking completed.\n${JSON.stringify({ status: "ok", distinct: 539, depth: 12 })}\n`,
    };

    const verdict = judgeRun(passCheck, undefined, run);

    expect(verdict).toStrictEqual({
      passed: true,
      summary: `ok    ${SESSION}/SessionRefresh.cfg: no violation (539 distinct states, depth 12)`,
    });
  });

  it("should pass a Broken Config that breaks its expected invariant", () => {
    const run = {
      exitCode: 12,
      stdout: JSON.stringify({
        status: "invariant",
        name: "OneRequestPerToken",
        distinct: 118,
        depth: 5,
      }),
    };

    const verdict = judgeRun(brokenCheck, "OneRequestPerToken", run);

    expect(verdict).toStrictEqual({
      passed: true,
      summary: `ok    ${SESSION}/SessionRefresh.no-lock.broken.cfg: OneRequestPerToken is violated, as expected (118 distinct states, depth 5)`,
    });
  });

  it("should pass a Broken Config that breaks liveness when it expects liveness", () => {
    const run = {
      exitCode: 13,
      stdout: JSON.stringify({ status: "liveness", distinct: 539, depth: 12 }),
    };

    const verdict = judgeRun(brokenCheck, "liveness", run);

    expect(verdict.passed).toBe(true);
  });

  it("should fail a Broken Config that passes", () => {
    const run = {
      exitCode: 0,
      stdout: JSON.stringify({ status: "ok", distinct: 539, depth: 12 }),
    };

    const verdict = judgeRun(brokenCheck, "OneRequestPerToken", run);

    expect(verdict).toStrictEqual({
      passed: false,
      summary: `FAIL  ${SESSION}/SessionRefresh.no-lock.broken.cfg: expected a violation of OneRequestPerToken, got ok`,
    });
  });

  it("should fail a Broken Config that breaks another property", () => {
    const run = {
      exitCode: 12,
      stdout: JSON.stringify({ status: "invariant", name: "TypeOK" }),
    };

    const verdict = judgeRun(brokenCheck, "OneRequestPerToken", run);

    expect(verdict.summary).toBe(
      `FAIL  ${SESSION}/SessionRefresh.no-lock.broken.cfg: expected a violation of OneRequestPerToken, got invariant TypeOK`
    );
  });

  it("should fail a Broken Config that names no property", () => {
    const run = {
      exitCode: 12,
      stdout: JSON.stringify({ status: "invariant", name: "TypeOK" }),
    };

    const verdict = judgeRun(brokenCheck, undefined, run);

    expect(verdict.summary).toBe(
      `FAIL  ${SESSION}/SessionRefresh.no-lock.broken.cfg: a Broken Config needs a "\\* expect: <property>" line`
    );
  });

  it("should fail a config whose Spec Check finds a violation", () => {
    const run = {
      exitCode: 12,
      stdout: JSON.stringify({
        status: "invariant",
        name: "OneRequestPerToken",
      }),
    };

    const verdict = judgeRun(passCheck, undefined, run);

    expect(verdict.summary).toBe(
      `FAIL  ${SESSION}/SessionRefresh.cfg: expected no violation, got invariant OneRequestPerToken`
    );
  });

  it("should fail a run that gives no JSON result", () => {
    const run = {
      exitCode: 150,
      stdout: "Parse error in SessionRefresh.tla\n",
    };

    const verdict = judgeRun(passCheck, undefined, run);

    expect(verdict.summary).toBe(
      `FAIL  ${SESSION}/SessionRefresh.cfg: everystate gave no JSON result (exit 150)`
    );
  });

  test.prop([
    fc.constantFrom(passCheck, brokenCheck),
    wrongExitArb,
    fc.option(fc.string(), { nil: undefined }),
  ])(
    "should never pass a run whose exit code does not agree with its status",
    (check, { status, exitCode }, name) => {
      const run = { exitCode, stdout: JSON.stringify({ status, name }) };

      const verdict = judgeRun(check, name ?? status, run);

      expect(verdict.passed).toBe(false);
    }
  );
});
