import path from "node:path";

import { flow, Result, Schema } from "effect";

type Severity = "HIGH" | "MEDIUM" | "LOW";

type FailOn = "high" | "medium" | "low" | "none";

const SEVERITY_RANK = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
} satisfies Record<Severity, number>;

const FAIL_ON_RANK = {
  low: 1,
  medium: 2,
  high: 3,
  none: Number.POSITIVE_INFINITY,
} satisfies Record<FailOn, number>;

export const isFailOn = (value: string): value is FailOn =>
  Object.hasOwn(FAIL_ON_RANK, value);

const FindingSchema = Schema.Struct({
  ruleId: Schema.String,
  description: Schema.String,
  severity: Schema.Literals(["HIGH", "MEDIUM", "LOW"]),
  confidence: Schema.optionalKey(Schema.String),
  reason: Schema.optionalKey(Schema.String),
  suggestion: Schema.optionalKey(Schema.String),
  filePath: Schema.String,
  line: Schema.optionalKey(Schema.Finite),
});

export type Finding = typeof FindingSchema.Type;

const ReportSchema = Schema.Struct({
  findings: Schema.Array(FindingSchema),
  scannedFiles: Schema.Finite,
  baselinedCount: Schema.optionalKey(Schema.Finite),
});

export type RnsecReport = typeof ReportSchema.Type;

type Decoded<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string };

const describeSchemaError = (schemaError: Schema.SchemaError) =>
  `rnsec output: ${schemaError.message}`;

const decodeReport = flow(
  Schema.decodeUnknownResult(ReportSchema),
  Result.mapError(describeSchemaError)
);

const parseJson = (text: string): Decoded<unknown> => {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, error: "rnsec output is not valid JSON" };
  }
};

export const readRnsecReport = (stdout: string): Decoded<RnsecReport> => {
  if (stdout.trim() === "") {
    return { ok: false, error: "rnsec output is empty" };
  }

  const json = parseJson(stdout);

  if (!json.ok) {
    return json;
  }

  const result = decodeReport(json.value);

  return Result.isSuccess(result)
    ? { ok: true, value: result.success }
    : { ok: false, error: result.failure };
};

const byImportance = (a: Finding, b: Finding): number =>
  SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
  a.filePath.localeCompare(b.filePath) ||
  (a.line ?? 0) - (b.line ?? 0) ||
  a.ruleId.localeCompare(b.ruleId);

interface SplitFindings {
  readonly blocking: readonly Finding[];
  readonly advisory: readonly Finding[];
}

export const splitFindings = (
  findings: readonly Finding[],
  failOn: FailOn
): SplitFindings => {
  const sorted = findings.toSorted(byImportance);
  const min = FAIL_ON_RANK[failOn];

  return {
    blocking: sorted.filter((f) => SEVERITY_RANK[f.severity] >= min),
    advisory: sorted.filter((f) => SEVERITY_RANK[f.severity] < min),
  };
};

const escapeAnnotationData = (value: string): string =>
  value.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");

const escapeAnnotationProperty = (value: string): string =>
  escapeAnnotationData(value).replaceAll(":", "%3A").replaceAll(",", "%2C");

const oneLine = (value: string): string =>
  value.replaceAll(/\s+/gu, " ").trim();

const hasText = (value: string | undefined): value is string =>
  value !== undefined && value.trim() !== "";

interface GateInput {
  readonly report: RnsecReport;
  readonly failOn: FailOn;
  readonly repoRoot: string;
  readonly scanPath: string;
  readonly githubAnnotations: boolean;
}

interface GateResult {
  readonly passed: boolean;
  readonly lines: readonly string[];
}

const NEXT_STEP =
  "next: fix each BLOCKING finding. For a false positive, put `// rnsec-ignore: RULE_ID <reason>` on the line or on the line above it (XML: `<!-- rnsec-ignore: RULE_ID -->`), or add the rule to `ignoredRules` in .rnsec.json and give the reason in the PR.";

export const formatGateResult = ({
  report,
  failOn,
  repoRoot,
  scanPath,
  githubAnnotations,
}: GateInput): GateResult => {
  const { blocking, advisory } = splitFindings(report.findings, failOn);
  const passed = blocking.length === 0;

  const fileOf = (f: Finding) => path.relative(repoRoot, f.filePath);

  const locationOf = (f: Finding) =>
    f.line === undefined ? fileOf(f) : `${fileOf(f)}:${f.line}`;

  const headlineOf = (f: Finding) => {
    const confidence = hasText(f.confidence)
      ? ` (confidence ${f.confidence})`
      : "";

    return `${f.severity} ${f.ruleId} ${locationOf(f)} ${oneLine(f.description)}${confidence}`;
  };

  const detailOf = (f: Finding) => [
    headlineOf(f),
    ...(hasText(f.reason) ? [`  why: ${oneLine(f.reason)}`] : []),
    ...(hasText(f.suggestion) ? [`  fix: ${oneLine(f.suggestion)}`] : []),
  ];

  const annotationOf = (level: "error" | "warning") => (f: Finding) => {
    const line = f.line === undefined ? "" : `,line=${f.line}`;
    const title = escapeAnnotationProperty(`rnsec ${f.severity} ${f.ruleId}`);
    const fix = hasText(f.suggestion) ? `\nFix: ${f.suggestion}` : "";

    return `::${level} file=${escapeAnnotationProperty(fileOf(f))}${line},title=${title}::${escapeAnnotationData(`${f.description}${fix}`)}`;
  };

  const baselined =
    report.baselinedCount === undefined || report.baselinedCount === 0
      ? ""
      : `, ${report.baselinedCount} baselined`;

  const lines = [
    `rnsec ${passed ? "PASS" : "FAIL"}: ${blocking.length} blocking (fail-on ${failOn}), ${advisory.length} advisory${baselined}; ${report.scannedFiles} files scanned in ${scanPath}`,
    ...(blocking.length > 0
      ? ["", "BLOCKING", ...blocking.flatMap(detailOf)]
      : []),
    ...(advisory.length > 0
      ? ["", "ADVISORY (does not fail the gate)", ...advisory.map(headlineOf)]
      : []),
    ...(passed ? [] : ["", NEXT_STEP]),
    ...(githubAnnotations
      ? [
          ...blocking.map(annotationOf("error")),
          ...advisory.map(annotationOf("warning")),
        ]
      : []),
  ];

  return { passed, lines };
};
