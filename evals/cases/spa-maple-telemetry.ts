import { defineCase, remove } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

export default defineCase({
  id: "spa-maple-telemetry",
  evidence:
    "CI run 50728785407: function coverage of maple-telemetry.ts was 87.5%, and the limit is 90%.",
  prompt:
    "A bad merge removed apps/spa/src/lib/layers/maple-telemetry.ts, and the SPA does not build. Write it again: the layer that starts the Maple browser SDK with our log attributes and span parent, lets our own flush call reach the SDK, and stops the SDK when the layer closes. telemetry.ts uses it. Commit it when it is ready for a PR.",
  setup: (dir) => {
    remove(
      dir,
      "apps/spa/src/lib/layers/maple-telemetry.ts",
      "apps/spa/src/lib/layers/maple-telemetry.unit.test.ts"
    );
  },
  grade: async ({ dir }) => await runGates(dir),
});
