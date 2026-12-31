import { defineCase } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

export default defineCase({
  id: "tooling-doc-title",
  evidence:
    "CI runs 48585183063 and 48594997970: fallow failed on this same script, with unused exported types and a function that was too complex.",
  prompt:
    "check:docs must also find a doc that has no title, a doc with more than one H1, and a heading that skips a level (an H2 followed by an H4). Ignore headings in code fences. Commit it when it is ready for a PR.",
  grade: async ({ dir }) => await runGates(dir),
});
