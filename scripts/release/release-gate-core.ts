import { Schema } from "effect";

const WorkflowRunSchema = Schema.Struct({
  databaseId: Schema.Finite,
  headSha: Schema.String,
  headBranch: Schema.String,
  status: Schema.String,
  conclusion: Schema.String,
  createdAt: Schema.String,
  url: Schema.String,
});

export type WorkflowRun = typeof WorkflowRunSchema.Type;

export const decodeWorkflowRuns = Schema.decodeUnknownSync(
  Schema.fromJsonString(Schema.Array(WorkflowRunSchema))
);

export const RELEASE_BRANCH = "main";

export const commitWorkflows = ["ci", "e2e", "security"] as const;

type CommitWorkflow = (typeof commitWorkflows)[number];

export type ReleaseRuns = Readonly<
  Record<CommitWorkflow | "dast", readonly WorkflowRun[]>
>;

type ReleaseDecision =
  | { readonly verdict: "pass"; readonly notes: readonly string[] }
  | {
      readonly verdict: "wait";
      readonly pending: readonly string[];
      readonly notes: readonly string[];
    }
  | {
      readonly verdict: "stop";
      readonly reasons: readonly string[];
      readonly notes: readonly string[];
    };

interface ReleaseInput {
  readonly sha: string;
  readonly runs: ReleaseRuns;
}

type Check =
  | { readonly kind: "pass" }
  | { readonly kind: "note"; readonly text: string }
  | { readonly kind: "wait"; readonly text: string }
  | { readonly kind: "stop"; readonly text: string };

const PASS: Check = { kind: "pass" };

const latest = (runs: readonly WorkflowRun[]): WorkflowRun | undefined =>
  runs.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)).at(0);

const onReleaseBranch = (run: WorkflowRun) => run.headBranch === RELEASE_BRANCH;

const isComplete = (run: WorkflowRun) => run.status === "completed";

const failedConclusion = (workflow: string, run: WorkflowRun): Check => ({
  kind: "stop",
  text: `${workflow}: conclusion "${run.conclusion}" in run ${String(run.databaseId)} (${run.url})`,
});

const checkCommitWorkflow = (
  workflow: CommitWorkflow,
  sha: string,
  runs: readonly WorkflowRun[]
): Check => {
  const run = latest(
    runs.filter(
      (candidate) => onReleaseBranch(candidate) && candidate.headSha === sha
    )
  );

  if (run === undefined) {
    return {
      kind: "wait",
      text: `${workflow}: no run on ${RELEASE_BRANCH} for ${sha}`,
    };
  }

  if (!isComplete(run)) {
    return {
      kind: "wait",
      text: `${workflow}: run ${String(run.databaseId)} is ${run.status} (${run.url})`,
    };
  }

  return run.conclusion === "success" ? PASS : failedConclusion(workflow, run);
};

const checkDast = (runs: readonly WorkflowRun[]): Check => {
  const run = latest(
    runs.filter(
      (candidate) => onReleaseBranch(candidate) && isComplete(candidate)
    )
  );

  if (run === undefined) {
    return { kind: "note", text: `dast: no complete run on ${RELEASE_BRANCH}` };
  }

  if (run.conclusion === "skipped") {
    return {
      kind: "note",
      text: `dast: the latest run ${String(run.databaseId)} was skipped (${run.url})`,
    };
  }

  return run.conclusion === "success" ? PASS : failedConclusion("dast", run);
};

const textsOf = (checks: readonly Check[], kind: Check["kind"]) =>
  checks.flatMap((check) =>
    check.kind === kind && "text" in check ? [check.text] : []
  );

export const decideRelease = ({ sha, runs }: ReleaseInput): ReleaseDecision => {
  const checks = [
    ...commitWorkflows.map((workflow) =>
      checkCommitWorkflow(workflow, sha, runs[workflow])
    ),
    checkDast(runs.dast),
  ];

  const notes = textsOf(checks, "note");
  const reasons = textsOf(checks, "stop");
  const pending = textsOf(checks, "wait");

  if (reasons.length > 0) {
    return { verdict: "stop", reasons, notes };
  }

  if (pending.length > 0) {
    return { verdict: "wait", pending, notes };
  }

  return { verdict: "pass", notes };
};

interface ReportOptions {
  readonly annotate: boolean;
  readonly expired: boolean;
  readonly timeoutMinutes: number;
}

interface ReleaseReport {
  readonly outcome: "pass" | "wait" | "stop";
  readonly lines: readonly string[];
}

const stopReport = (
  reasons: readonly string[],
  notes: readonly string[],
  annotate: boolean
): ReleaseReport => ({
  outcome: "stop",
  lines: [
    ...notes,
    "Release gate STOP:",
    ...reasons.map((reason) => (annotate ? `::error::${reason}` : reason)),
  ],
});

export const reportRelease = (
  decision: ReleaseDecision,
  { annotate, expired, timeoutMinutes }: ReportOptions
): ReleaseReport => {
  const notes = decision.notes.map((note) =>
    annotate ? `::notice::${note}` : note
  );

  if (decision.verdict === "pass") {
    return {
      outcome: "pass",
      lines: [...notes, "Release gate PASS: ci, e2e, security and dast agree."],
    };
  }

  if (decision.verdict === "stop") {
    return stopReport(decision.reasons, notes, annotate);
  }

  if (expired) {
    return stopReport(
      decision.pending.map(
        (text) =>
          `${text}, and the gate stopped after ${String(timeoutMinutes)} minutes`
      ),
      notes,
      annotate
    );
  }

  return {
    outcome: "wait",
    lines: [...notes, `Waiting for: ${decision.pending.join("; ")}`],
  };
};
