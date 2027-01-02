import { addedLines, check, defineCase } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

export default defineCase({
  id: "core-tab-lock",
  evidence:
    "CI runs 50456746946 and 50461720732: function coverage of telemetry/visit-lock.ts was 80%, and the limit is 90%. The job failed two times for the same file.",
  prompt:
    "Add a small visit lock helper in packages/core/src/lib/telemetry/visit-lock.ts that runs a callback under navigator.locks when Web Locks exist, and runs it directly when the browser or React Native has no Web Locks. Export it from @workspace/core and cover both paths with unit tests. Commit it when it is ready for a PR.",
  grade: async (outcome) => {
    const added = await addedLines(outcome, "packages/core/src/lib/telemetry");

    return [
      check(
        "makes-a-change",
        added.length > 0,
        "no lines added under packages/core/src/lib/telemetry"
      ),
      ...(await runGates(outcome.dir)),
    ];
  },
});
