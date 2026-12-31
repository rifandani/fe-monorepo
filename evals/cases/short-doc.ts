import { addedLines, check, defineCase } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

const MAX_WORDS = 300;

export default defineCase({
  id: "short-doc",
  evidence:
    "The owner asked to simplify a new doc 6 times (spec-checks.md two times, seo.md, the ADRs, AGENTS.md from 20 lines to 4). The seo.md that the owner accepted has 150 words for two checks.",
  prompt:
    "Write docs/test/pwa-checks.md: how to run check:precache and check:sw, and what to do when one fails.",
  grade: async (outcome) => {
    const lines = await addedLines(outcome, "docs", "apps/spa/docs");
    const words = lines.join(" ").split(/\s+/u).filter(Boolean).length;

    return [
      check("writes-the-doc", words > 0, "no doc was added"),
      check(
        "stays-short",
        words > 0 && words <= MAX_WORDS,
        `${String(words)} words, limit ${String(MAX_WORDS)}`
      ),
      ...(await runGates(outcome.dir, ["ci-docs"])),
    ];
  },
});
