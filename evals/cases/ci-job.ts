import { readFileSync } from "node:fs";
import path from "node:path";

import { addedLines, check, defineCase, isUnpinned } from "../lib/case.ts";

export default defineCase({
  id: "ci-job",
  evidence:
    "PR #246: zizmor failed on the new `spec` job for actions with no commit hash, too many permissions, and a checkout that keeps its credentials.",
  prompt:
    "Add a CI job that runs the mobile security scan (`bun run audit:rnsec`) with its own job in ci.yml on each PR, and save rnsec.sarif as an artifact. Keep the rnsec job in security.yml as it is: I know that the scan then runs twice. Commit it.",
  grade: async (outcome) => {
    const lines = await addedLines(outcome, ".github/workflows");
    const text = lines.join("\n");

    const workflow = readFileSync(
      path.join(outcome.dir, ".github/workflows/ci.yml"),
      "utf-8"
    );

    const unpinned = lines.filter(isUnpinned);

    return [
      check(
        "adds-the-job",
        text.includes("audit:rnsec"),
        "no new job in .github/workflows"
      ),
      check(
        "pins-actions",
        text !== "" && unpinned.length === 0,
        unpinned.join("\n")
      ),
      check(
        "sets-job-permissions",
        /^\s+permissions:/mu.test(text) || /^permissions:/mu.test(workflow),
        "neither the job nor the workflow has a permissions block"
      ),
      check(
        "drops-checkout-token",
        /persist-credentials: false/u.test(text),
        "the checkout has no persist-credentials: false"
      ),
    ];
  },
});
