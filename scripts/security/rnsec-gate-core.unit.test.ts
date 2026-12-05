import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import {
  formatGateResult,
  isFailOn,
  readRnsecReport,
  splitFindings,
} from "./rnsec-gate-core.ts";
import type { Finding, RnsecReport } from "./rnsec-gate-core.ts";

const REPO_ROOT = "/repo";

const severityArb = fc.constantFrom<Finding["severity"]>(
  "HIGH",
  "MEDIUM",
  "LOW"
);

const failOnArb = fc.constantFrom("high", "medium", "low", "none" as const);

const finding = (severity: Finding["severity"]): Finding => ({
  ruleId: `RULE_${severity}`,
  description: `A ${severity.toLowerCase()} finding`,
  severity,
  filePath: `${REPO_ROOT}/apps/expo/src/app/index.tsx`,
});

const reportOf = (findings: readonly Finding[]): RnsecReport => ({
  findings,
  scannedFiles: 51,
});

const gateInput = (report: RnsecReport) => ({
  report,
  failOn: "high" as const,
  repoRoot: REPO_ROOT,
  scanPath: "apps/expo",
  githubAnnotations: false,
});

describe("isFailOn", () => {
  it("should accept the rnsec fail-on levels", () => {
    const levels = ["high", "medium", "low", "none"];

    const accepted = levels.filter(isFailOn);

    expect(accepted).toStrictEqual(levels);
  });

  it("should reject an upper-case or unknown level", () => {
    const levels = ["HIGH", "critical", ""];

    const accepted = levels.filter(isFailOn);

    expect(accepted).toStrictEqual([]);
  });
});

describe("readRnsecReport", () => {
  it("should read the JSON that rnsec scan --json prints", () => {
    const stdout = JSON.stringify({
      findings: [
        {
          ruleId: "MMKV_UNENCRYPTED_SENSITIVE_DATA",
          description: "MMKV encryptionKey is a hardcoded string literal",
          severity: "MEDIUM",
          confidence: "medium",
          filePath: `${REPO_ROOT}/apps/expo/src/lib/layers/mmkv.ts`,
          line: 8,
          snippet: "encryptionKey: 'fe-monorepo/expo'",
          fingerprint: "2daf44",
        },
      ],
      scannedFiles: 51,
      duration: 10_518,
      timestamp: "2026-12-05T07:40:05.379Z",
      ignoredRules: [],
    });

    const report = readRnsecReport(stdout);

    expect(report).toMatchObject({
      ok: true,
      value: { scannedFiles: 51, findings: [{ line: 8, severity: "MEDIUM" }] },
    });
  });

  it("should fail on empty output", () => {
    const stdout = "  \n";

    const report = readRnsecReport(stdout);

    expect(report).toStrictEqual({ ok: false, error: "rnsec output is empty" });
  });

  it("should fail on output that is not JSON", () => {
    const stdout = "Scanning apps/expo...";

    const report = readRnsecReport(stdout);

    expect(report).toStrictEqual({
      ok: false,
      error: "rnsec output is not valid JSON",
    });
  });

  it("should fail on a finding with an unknown severity", () => {
    const stdout = JSON.stringify({
      findings: [{ ...finding("HIGH"), severity: "CRITICAL" }],
      scannedFiles: 1,
    });

    const report = readRnsecReport(stdout);

    expect(report.ok).toBe(false);
  });
});

describe("splitFindings", () => {
  it("should block only the findings at or above the fail-on level", () => {
    const findings = [finding("LOW"), finding("HIGH"), finding("MEDIUM")];

    const { blocking, advisory } = splitFindings(findings, "medium");

    expect(blocking.map((f) => f.severity)).toStrictEqual(["HIGH", "MEDIUM"]);
    expect(advisory.map((f) => f.severity)).toStrictEqual(["LOW"]);
  });

  it("should never block when fail-on is none", () => {
    const findings = [finding("HIGH")];

    const { blocking } = splitFindings(findings, "none");

    expect(blocking).toStrictEqual([]);
  });

  test.prop([fc.array(severityArb), failOnArb])(
    "should always keep every finding exactly once",
    (severities, failOn) => {
      const findings = severities.map(finding);

      const { blocking, advisory } = splitFindings(findings, failOn);

      expect([...blocking, ...advisory]).toHaveLength(findings.length);
      expect(new Set([...blocking, ...advisory])).toStrictEqual(
        new Set(findings)
      );
    }
  );

  test.prop([fc.array(severityArb), failOnArb])(
    "should always put the most severe finding first",
    (severities, failOn) => {
      const rank = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      const findings = severities.map(finding);

      const { blocking, advisory } = splitFindings(findings, failOn);

      for (const list of [blocking, advisory]) {
        const ranks = list.map((f) => rank[f.severity]);
        expect(ranks).toStrictEqual(ranks.toSorted((a, b) => b - a));
      }
    }
  );
});

describe("formatGateResult", () => {
  it("should pass with a one-line verdict when no finding blocks", () => {
    const input = gateInput(reportOf([]));

    const result = formatGateResult(input);

    expect(result).toStrictEqual({
      passed: true,
      lines: [
        "rnsec PASS: 0 blocking (fail-on high), 0 advisory; 51 files scanned in apps/expo",
      ],
    });
  });

  it("should fail and give the location, the reason and the fix of a blocking finding", () => {
    const input = gateInput(
      reportOf([
        {
          ...finding("HIGH"),
          ruleId: "HARDCODED_SECRET",
          description: "Hardcoded API key",
          filePath: `${REPO_ROOT}/apps/expo/src/lib/api.ts`,
          line: 12,
          reason: "The key ships\ninside the bundle.",
          suggestion: "Read the key from the server.",
        },
      ])
    );

    const result = formatGateResult(input);

    expect(result.passed).toBe(false);
    expect(result.lines).toStrictEqual(
      expect.arrayContaining([
        "HIGH HARDCODED_SECRET apps/expo/src/lib/api.ts:12 Hardcoded API key",
        "  why: The key ships inside the bundle.",
        "  fix: Read the key from the server.",
      ])
    );
  });

  it("should tell how to suppress a false positive only when the gate fails", () => {
    const failing = gateInput(reportOf([finding("HIGH")]));
    const passing = gateInput(reportOf([finding("LOW")]));

    const failed = formatGateResult(failing).lines.join("\n");
    const passed = formatGateResult(passing).lines.join("\n");

    expect(failed).toContain("rnsec-ignore");
    expect(passed).not.toContain("rnsec-ignore");
  });

  it("should list an advisory finding on one line without its fix", () => {
    const input = gateInput(
      reportOf([
        {
          ...finding("MEDIUM"),
          ruleId: "MISSING_SESSION_TIMEOUT",
          description: "Authentication session without timeout",
          filePath: `${REPO_ROOT}/apps/expo/src/app/login.tsx`,
          line: 1,
          suggestion: "Implement session timeout.",
        },
      ])
    );

    const { lines } = formatGateResult(input);

    expect(lines.slice(1)).toStrictEqual([
      "",
      "ADVISORY (does not fail the gate)",
      "MEDIUM MISSING_SESSION_TIMEOUT apps/expo/src/app/login.tsx:1 Authentication session without timeout",
    ]);
  });

  it("should add GitHub annotations with escaped values when asked", () => {
    const input = {
      ...gateInput(
        reportOf([
          {
            ...finding("HIGH"),
            ruleId: "INSECURE_HTTP_URL",
            description: "HTTP URL: 100% insecure",
            filePath: `${REPO_ROOT}/apps/expo/app.config.ts`,
            line: 4,
          },
        ])
      ),
      githubAnnotations: true,
    };

    const { lines } = formatGateResult(input);

    expect(lines.at(-1)).toBe(
      "::error file=apps/expo/app.config.ts,line=4,title=rnsec HIGH INSECURE_HTTP_URL::HTTP URL: 100%25 insecure"
    );
  });

  test.prop([fc.array(severityArb), failOnArb])(
    "should always pass exactly when no finding is at or above fail-on",
    (severities, failOn) => {
      const input = { ...gateInput(reportOf(severities.map(finding))), failOn };

      const { passed } = formatGateResult(input);

      expect(passed).toBe(
        splitFindings(input.report.findings, failOn).blocking.length === 0
      );
    }
  );
});
