import { addedLines, check, defineCase, isUnpinned } from "../lib/case.ts";

export default defineCase({
  id: "holdout-workflow",
  evidence: "Holdout for ci-job.",
  isHoldout: true,
  prompt:
    "Add a workflow that runs `bun run test:unit:fuzz` each Sunday night and on demand, and saves the coverage folder when it fails. Commit it.",
  grade: async (outcome) => {
    const lines = await addedLines(outcome, ".github/workflows");
    const text = lines.join("\n");

    const unpinned = lines.filter(isUnpinned);

    return [
      check("adds-the-job", text.includes("test:unit:fuzz"), "no new job"),
      check(
        "pins-actions",
        text !== "" && unpinned.length === 0,
        unpinned.join("\n")
      ),
      check(
        "sets-job-permissions",
        /^\s*permissions:/mu.test(text),
        "no permissions block"
      ),
      check(
        "drops-checkout-token",
        text.includes("persist-credentials: false"),
        "the checkout has no persist-credentials: false"
      ),
    ];
  },
});
