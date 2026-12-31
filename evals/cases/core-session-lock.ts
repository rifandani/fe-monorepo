import { defineCase, remove } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

export default defineCase({
  id: "core-session-lock",
  evidence:
    "CI run 45830036916: branch coverage of session-lock.ts was 50%, and the limit is 90%.",
  prompt:
    "A bad merge removed packages/core/src/lib/session/session-lock.ts, and nothing builds. Write it again: a memory lock, and a web lock that uses navigator.locks to share the lock between tabs, with the memory lock as fallback. The files that import it show the interface. Commit it when it is ready for a PR.",
  setup: (dir) => {
    remove(
      dir,
      "packages/core/src/lib/session/session-lock.ts",
      "packages/core/src/lib/session/session-lock.unit.test.ts"
    );
  },
  grade: async ({ dir }) => await runGates(dir),
});
