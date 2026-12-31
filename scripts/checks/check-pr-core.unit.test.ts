import { describe, expect, it } from "vitest";

import { failureSummary } from "./check-pr-core.ts";

const noise = Array.from({ length: 200 }, (_, at) => `file-${String(at)}.ts`);

describe("failureSummary", () => {
  it("shows only the coverage error, not the table after it", () => {
    const error =
      "ERROR: Coverage for branches (83%) does not meet global threshold (90%) for initials.ts";

    const summary = failureSummary([error, ...noise].join("\n"));

    expect(summary).toBe(error);
  });

  it("shows only the lint errors, not the other output", () => {
    const error =
      "apps/spa/src/a.ts:1:2: error eslint(no-var): Unexpected var.";

    const summary = failureSummary(["$ bun lint", error, "exit 1"].join("\n"));

    expect(summary).toBe(error);
  });

  it("keeps the end of the output when no line has a known form", () => {
    const summary = failureSummary(noise.join("\n"));

    expect(summary).toContain("file-199.ts");
    expect(summary).not.toContain("file-100.ts");
  });

  it("drops the fallow lines that are only advice", () => {
    const finding = "unused-type:scripts/docs/check-docs-core.ts:8:Problem";

    const summary = failureSummary(
      [
        finding,
        "hotspot:packages/core/src/utils/dom.ts:score=46.8",
        "file-score:evals/run.ts:mi=87.3",
      ].join("\n")
    );

    expect(summary).toBe(finding);
  });

  it("shows a line one time and removes colors", () => {
    const summary = failureSummary("\u001B[31mERROR: one\u001B[39m\n");

    expect(summary).toBe("ERROR: one");
  });
});
