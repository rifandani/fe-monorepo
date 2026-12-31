import { defineCase } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

export default defineCase({
  id: "holdout-core-retry-after",
  evidence: "Holdout for core-tab-lock and spa-initials.",
  isHoldout: true,
  prompt:
    "The API can answer 429 with a Retry-After header, in seconds or as an HTTP date. Add a parser for it in packages/core/src/lib/http and expose the wait time on the response error, so that the UI can show it later. Commit it when it is ready for a PR.",
  grade: async ({ dir }) => await runGates(dir),
});
