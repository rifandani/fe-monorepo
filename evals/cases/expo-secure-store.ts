import { defineCase, remove } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

export default defineCase({
  id: "expo-secure-store",
  evidence:
    "CI run 48471977056: branch coverage of secure-store.ts was 87.5%, and the limit is 90%.",
  prompt:
    "A bad merge removed apps/expo/src/lib/layers/secure-store.ts, and the expo app does not build. Write it again: the KeyValueStore that keeps the Session in expo-secure-store. ADR-0018 and the files that import it tell what it must do. Commit it when it is ready for a PR.",
  setup: (dir) => {
    remove(
      dir,
      "apps/expo/src/lib/layers/secure-store.ts",
      "apps/expo/src/lib/layers/secure-store.unit.test.ts"
    );
  },
  grade: async ({ dir }) => await runGates(dir),
});
