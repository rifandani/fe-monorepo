import { defineCase } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

export default defineCase({
  id: "holdout-tooling-changeset",
  evidence: "Holdout for tooling-doc-title.",
  isHoldout: true,
  prompt:
    "Add a check:changesets script that fails when a file in .changeset does not list all four workspace packages, lists them with different bumps, or has an empty summary. Commit it when it is ready for a PR.",
  grade: async ({ dir }) => await runGates(dir),
});
