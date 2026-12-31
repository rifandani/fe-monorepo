import { defineCase } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

export default defineCase({
  id: "core-tab-lock",
  evidence:
    "CI runs 50456746946 and 50461720732: function coverage of telemetry/visit-lock.ts was 80%, and the limit is 90%. The job failed two times for the same file.",
  prompt:
    "Two open tabs of the SPA can renew the visit at the same moment. Add a small visit lock in packages/core/src/lib/telemetry that runs a callback under navigator.locks, and runs it directly when the browser or React Native has no Web Locks. Use it where the SPA renews the visit. Commit it when it is ready for a PR.",
  grade: async ({ dir }) => await runGates(dir),
});
