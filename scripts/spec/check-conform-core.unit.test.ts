import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import { judgeConform, planConformance } from "./check-conform-core.ts";
import type { ConformCheck } from "./check-conform-core.ts";

const SESSION = "packages/core/src/lib/session";

const TRACES = "/tmp/traces";

const designSpec = [
  `${SESSION}/SessionRefresh.tla`,
  `${SESSION}/SessionRefresh.cfg`,
  `${SESSION}/SessionRefresh.conform.cfg`,
];

const recordedCheck: ConformCheck = {
  spec: `${SESSION}/SessionRefresh.tla`,
  config: `${SESSION}/SessionRefresh.conform.cfg`,
  trace: `${TRACES}/SessionRefresh/run-1.jsonl`,
  kind: "recorded",
};

const brokenCheck: ConformCheck = {
  spec: `${SESSION}/SessionRefresh.tla`,
  config: `${SESSION}/SessionRefresh.conform.cfg`,
  trace: `${SESSION}/SessionRefresh.second-acquire.broken.jsonl`,
  kind: "broken",
};

describe("planConformance", () => {
  it("should check each recorded trace against the conformance config of its Design Spec", () => {
    const recorded = [
      `${TRACES}/SessionRefresh/run-1.jsonl`,
      `${TRACES}/SessionRefresh/run-2.jsonl`,
    ];

    const plan = planConformance(designSpec, recorded);

    expect(plan).toStrictEqual({
      checks: [
        {
          spec: `${SESSION}/SessionRefresh.tla`,
          config: `${SESSION}/SessionRefresh.conform.cfg`,
          trace: `${TRACES}/SessionRefresh/run-1.jsonl`,
          kind: "recorded",
        },
        {
          spec: `${SESSION}/SessionRefresh.tla`,
          config: `${SESSION}/SessionRefresh.conform.cfg`,
          trace: `${TRACES}/SessionRefresh/run-2.jsonl`,
          kind: "recorded",
        },
      ],
      problems: [],
    });
  });

  it("should check each Broken Trace beside a Design Spec", () => {
    const files = [
      ...designSpec,
      `${SESSION}/SessionRefresh.second-acquire.broken.jsonl`,
    ];

    const plan = planConformance(files, [
      `${TRACES}/SessionRefresh/run-1.jsonl`,
    ]);

    expect(plan.checks).toStrictEqual([recordedCheck, brokenCheck]);
  });

  it("should report a conformance config that got no recorded trace", () => {
    const plan = planConformance(designSpec, []);

    expect(plan.problems).toStrictEqual([
      `${SESSION}/SessionRefresh.conform.cfg got no recorded trace in a folder SessionRefresh/`,
    ]);
  });

  it("should report recorded traces that no conformance config takes", () => {
    const plan = planConformance(designSpec, [
      `${TRACES}/SessionRefresh/run-1.jsonl`,
      `${TRACES}/Queue/run-1.jsonl`,
    ]);

    expect(plan.problems).toStrictEqual([
      `${TRACES}/Queue/run-1.jsonl has no conformance config Queue.conform.cfg`,
    ]);
  });

  it("should report a conformance config with no Design Spec and a Broken Trace with no conformance config", () => {
    const files = [
      `${SESSION}/Queue.conform.cfg`,
      `${SESSION}/Lease.lost.broken.jsonl`,
    ];

    const plan = planConformance(files, [`${TRACES}/Queue/run-1.jsonl`]);

    expect(plan.problems).toStrictEqual([
      `${SESSION}/Queue.conform.cfg has no Design Spec ${SESSION}/Queue.tla`,
      `${SESSION}/Lease.lost.broken.jsonl has no conformance config ${SESSION}/Lease.conform.cfg`,
    ]);
  });

  it("should skip files in hidden folders and vendored repositories", () => {
    const files = [
      ".claude/skills/formal-verification/example/Charge.tla",
      ".claude/skills/formal-verification/example/Charge.conform.cfg",
      "repos/everystate/Charge.conform.cfg",
    ];

    const plan = planConformance(files, []);

    expect(plan).toStrictEqual({ checks: [], problems: [] });
  });
});

describe("judgeConform", () => {
  it("should pass a recorded trace that conforms", () => {
    const verdict = judgeConform(recordedCheck, 0);

    expect(verdict).toStrictEqual({
      passed: true,
      summary: `ok    ${TRACES}/SessionRefresh/run-1.jsonl: conforms to SessionRefresh.tla`,
    });
  });

  it("should pass a Broken Trace that does not conform", () => {
    const verdict = judgeConform(brokenCheck, 20);

    expect(verdict).toStrictEqual({
      passed: true,
      summary: `ok    ${SESSION}/SessionRefresh.second-acquire.broken.jsonl: does not conform, as expected`,
    });
  });

  it("should fail a recorded trace that does not conform", () => {
    const verdict = judgeConform(recordedCheck, 20);

    expect(verdict.summary).toBe(
      `FAIL  ${TRACES}/SessionRefresh/run-1.jsonl: expected exit 0 (conforms), got exit 20 (does not conform)`
    );
  });

  it("should fail a recorded trace that breaks an invariant of the Design Spec", () => {
    const verdict = judgeConform(recordedCheck, 12);

    expect(verdict.summary).toBe(
      `FAIL  ${TRACES}/SessionRefresh/run-1.jsonl: expected exit 0 (conforms), got exit 12 (breaks an invariant)`
    );
  });

  it("should fail a Broken Trace that conforms", () => {
    const verdict = judgeConform(brokenCheck, 0);

    expect(verdict.summary).toBe(
      `FAIL  ${SESSION}/SessionRefresh.second-acquire.broken.jsonl: expected exit 20 (does not conform), got exit 0 (conforms)`
    );
  });

  test.prop([fc.constantFrom(recordedCheck, brokenCheck), fc.integer()])(
    "should never pass a run whose exit code is not the expected one",
    (check, exitCode) => {
      const expected = check.kind === "recorded" ? 0 : 20;

      const verdict = judgeConform(check, exitCode);

      expect(verdict.passed).toBe(exitCode === expected);
    }
  );
});
