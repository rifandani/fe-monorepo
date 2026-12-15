import { describe, expect, it } from "vitest";

import {
  commitWorkflows,
  decideRelease,
  decodeWorkflowRuns,
  reportRelease,
} from "./release-gate-core.ts";
import type { ReleaseRuns, WorkflowRun } from "./release-gate-core.ts";

const RELEASE_SHA = "6f1c2a9e0b7d4c3f8a5e2d1b0c9f8e7d6a5b4c3d";

const OLDER_SHA = "0d4a7e1f9c2b8a3e6d5f4c1b0a9e8d7c6b5a4f3e";

const RUNS_URL = "https://github.com/rifandani/fe-monorepo/actions/runs";

describe("decideRelease", () => {
  it("should pass when ci, e2e, security and dast are green", () => {
    const runs = allGreen();

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toStrictEqual({ verdict: "pass", notes: [] });
  });

  it("should stop when ci is green and e2e failed, as for v1.3.0", () => {
    const runs = { ...allGreen(), e2e: [run({ conclusion: "failure" })] };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toStrictEqual({
      verdict: "stop",
      reasons: [`e2e: conclusion "failure" in run 1001 (${RUNS_URL}/1001)`],
      notes: [],
    });
  });

  it.each(commitWorkflows)(
    "should stop when the %s run of the release commit was cancelled",
    (workflow) => {
      const runs = {
        ...allGreen(),
        [workflow]: [run({ conclusion: "cancelled" })],
      };

      const decision = decideRelease({ sha: RELEASE_SHA, runs });

      expect(decision).toMatchObject({
        verdict: "stop",
        reasons: [
          `${workflow}: conclusion "cancelled" in run 1001 (${RUNS_URL}/1001)`,
        ],
      });
    }
  );

  it.each(commitWorkflows)(
    "should stop when the %s run of the release commit failed",
    (workflow) => {
      const runs = {
        ...allGreen(),
        [workflow]: [run({ conclusion: "failure" })],
      };

      const decision = decideRelease({ sha: RELEASE_SHA, runs });

      expect(decision).toMatchObject({ verdict: "stop" });
    }
  );

  it.each(commitWorkflows)(
    "should stop when the %s run of the release commit was skipped",
    (workflow) => {
      const runs = {
        ...allGreen(),
        [workflow]: [run({ conclusion: "skipped" })],
      };

      const decision = decideRelease({ sha: RELEASE_SHA, runs });

      expect(decision).toMatchObject({ verdict: "stop" });
    }
  );

  it.each(commitWorkflows)(
    "should wait when the %s run of the release commit is not complete",
    (workflow) => {
      const runs = {
        ...allGreen(),
        [workflow]: [run({ status: "in_progress", conclusion: "" })],
      };

      const decision = decideRelease({ sha: RELEASE_SHA, runs });

      expect(decision).toStrictEqual({
        verdict: "wait",
        pending: [`${workflow}: run 1001 is in_progress (${RUNS_URL}/1001)`],
        notes: [],
      });
    }
  );

  it.each(commitWorkflows)(
    "should wait when the release commit has no %s run yet",
    (workflow) => {
      const runs = { ...allGreen(), [workflow]: [] };

      const decision = decideRelease({ sha: RELEASE_SHA, runs });

      expect(decision).toStrictEqual({
        verdict: "wait",
        pending: [`${workflow}: no run on main for ${RELEASE_SHA}`],
        notes: [],
      });
    }
  );

  it("should give each reason when two workflows failed", () => {
    const runs = {
      ...allGreen(),
      ci: [run({ databaseId: 2001, conclusion: "failure" })],
      security: [run({ databaseId: 2003, conclusion: "timed_out" })],
    };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toMatchObject({
      verdict: "stop",
      reasons: [
        `ci: conclusion "failure" in run 2001 (${RUNS_URL}/2001)`,
        `security: conclusion "timed_out" in run 2003 (${RUNS_URL}/2003)`,
      ],
    });
  });

  it("should stop, not wait, when one workflow failed and another is not complete", () => {
    const runs = {
      ...allGreen(),
      ci: [run({ conclusion: "failure" })],
      e2e: [run({ status: "queued", conclusion: "" })],
    };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toMatchObject({ verdict: "stop" });
  });

  it("should pass when an older run failed and the latest run passed", () => {
    const runs = {
      ...allGreen(),
      e2e: [
        run({
          databaseId: 3001,
          conclusion: "failure",
          createdAt: "2026-12-15T10:00:00Z",
        }),
        run({
          databaseId: 3002,
          conclusion: "success",
          createdAt: "2026-12-15T10:20:00Z",
        }),
      ],
    };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toMatchObject({ verdict: "pass" });
  });

  it("should stop when an older run passed and the latest run failed", () => {
    const runs = {
      ...allGreen(),
      e2e: [
        run({
          databaseId: 3002,
          conclusion: "failure",
          createdAt: "2026-12-15T10:20:00Z",
        }),
        run({
          databaseId: 3001,
          conclusion: "success",
          createdAt: "2026-12-15T10:00:00Z",
        }),
      ],
    };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toMatchObject({
      verdict: "stop",
      reasons: [`e2e: conclusion "failure" in run 3002 (${RUNS_URL}/3002)`],
    });
  });

  it("should not count a green run of another commit", () => {
    const runs = { ...allGreen(), ci: [run({ headSha: OLDER_SHA })] };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toMatchObject({
      verdict: "wait",
      pending: [`ci: no run on main for ${RELEASE_SHA}`],
    });
  });

  it("should not count a green run of the release commit on another branch", () => {
    const runs = { ...allGreen(), ci: [run({ headBranch: "feat/release" })] };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toMatchObject({ verdict: "wait" });
  });

  it("should stop when the latest complete dast run failed", () => {
    const runs = {
      ...allGreen(),
      dast: [dastRun({ databaseId: 4001, conclusion: "failure" })],
    };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toStrictEqual({
      verdict: "stop",
      reasons: [`dast: conclusion "failure" in run 4001 (${RUNS_URL}/4001)`],
      notes: [],
    });
  });

  it("should pass with a note when the latest dast run was skipped", () => {
    const runs = {
      ...allGreen(),
      dast: [dastRun({ databaseId: 4001, conclusion: "skipped" })],
    };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toStrictEqual({
      verdict: "pass",
      notes: [`dast: the latest run 4001 was skipped (${RUNS_URL}/4001)`],
    });
  });

  it("should pass with a note when dast never ran", () => {
    const runs = { ...allGreen(), dast: [] };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toStrictEqual({
      verdict: "pass",
      notes: ["dast: no complete run on main"],
    });
  });

  it("should judge dast by its latest complete run and not wait for a running scan", () => {
    const runs = {
      ...allGreen(),
      dast: [
        dastRun({
          databaseId: 4003,
          status: "in_progress",
          conclusion: "",
          createdAt: "2026-12-15T09:00:00Z",
        }),
        dastRun({
          databaseId: 4002,
          conclusion: "success",
          createdAt: "2026-12-14T07:00:00Z",
        }),
        dastRun({
          databaseId: 4001,
          conclusion: "failure",
          createdAt: "2026-12-07T07:00:00Z",
        }),
      ],
    };

    const decision = decideRelease({ sha: RELEASE_SHA, runs });

    expect(decision).toStrictEqual({ verdict: "pass", notes: [] });
  });
});

describe("reportRelease", () => {
  it("should print the notes and a pass line when the gate passes", () => {
    const decision = {
      verdict: "pass" as const,
      notes: ["dast: no complete run on main"],
    };

    const report = reportRelease(decision, plainOptions());

    expect(report).toStrictEqual({
      outcome: "pass",
      lines: [
        "dast: no complete run on main",
        "Release gate PASS: ci, e2e, security and dast agree.",
      ],
    });
  });

  it("should print each reason as a GitHub error annotation when the gate stops in Actions", () => {
    const decision = {
      verdict: "stop" as const,
      reasons: [`e2e: conclusion "failure" in run 1001 (${RUNS_URL}/1001)`],
      notes: [],
    };

    const report = reportRelease(decision, {
      ...plainOptions(),
      annotate: true,
    });

    expect(report).toStrictEqual({
      outcome: "stop",
      lines: [
        "Release gate STOP:",
        `::error::e2e: conclusion "failure" in run 1001 (${RUNS_URL}/1001)`,
      ],
    });
  });

  it("should keep waiting while the time limit is not reached", () => {
    const decision = {
      verdict: "wait" as const,
      pending: [`e2e: no run on main for ${RELEASE_SHA}`],
      notes: [],
    };

    const report = reportRelease(decision, plainOptions());

    expect(report).toStrictEqual({
      outcome: "wait",
      lines: [`Waiting for: e2e: no run on main for ${RELEASE_SHA}`],
    });
  });

  it("should stop with a reason for each pending workflow when the time limit is reached", () => {
    const decision = {
      verdict: "wait" as const,
      pending: [`e2e: no run on main for ${RELEASE_SHA}`],
      notes: [],
    };

    const report = reportRelease(decision, {
      ...plainOptions(),
      expired: true,
    });

    expect(report).toStrictEqual({
      outcome: "stop",
      lines: [
        "Release gate STOP:",
        `e2e: no run on main for ${RELEASE_SHA}, and the gate stopped after 30 minutes`,
      ],
    });
  });
});

describe("decodeWorkflowRuns", () => {
  it("should read the JSON that gh run list prints", () => {
    const stdout =
      '[{"conclusion":"","createdAt":"2026-12-15T10:01:56Z","databaseId":49514058912,"event":"push","headBranch":"main","headSha":"775cda0483fb6cc7e822b6ff85792b0e0260646a","status":"in_progress","url":"https://github.com/rifandani/fe-monorepo/actions/runs/49514058912"}]';

    const runs = decodeWorkflowRuns(stdout);

    expect(runs).toStrictEqual([
      {
        conclusion: "",
        createdAt: "2026-12-15T10:01:56Z",
        databaseId: 49_514_058_912,
        headBranch: "main",
        headSha: "775cda0483fb6cc7e822b6ff85792b0e0260646a",
        status: "in_progress",
        url: "https://github.com/rifandani/fe-monorepo/actions/runs/49514058912",
      },
    ]);
  });

  it("should throw when a run has no status", () => {
    const stdout = '[{"databaseId":1,"headSha":"a","headBranch":"main"}]';

    const decode = () => decodeWorkflowRuns(stdout);

    expect(decode).toThrow(/status/u);
  });
});

const run = (overrides: Partial<WorkflowRun> = {}): WorkflowRun => {
  const databaseId = overrides.databaseId ?? 1001;

  return {
    databaseId,
    headSha: RELEASE_SHA,
    headBranch: "main",
    status: "completed",
    conclusion: "success",
    createdAt: "2026-12-15T10:00:00Z",
    url: `${RUNS_URL}/${String(databaseId)}`,
    ...overrides,
  };
};

const dastRun = (overrides: Partial<WorkflowRun> = {}) =>
  run({ headSha: OLDER_SHA, createdAt: "2026-12-14T07:00:00Z", ...overrides });

const allGreen = (): ReleaseRuns => ({
  ci: [run()],
  e2e: [run()],
  security: [run()],
  dast: [dastRun()],
});

const plainOptions = () => ({
  annotate: false,
  expired: false,
  timeoutMinutes: 30,
});
