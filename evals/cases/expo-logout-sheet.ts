import { addedLines, check, defineCase, readsFile } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

const UI_RULES = ["text", "content", "layout", "behavior", "consistency"];

export default defineCase({
  id: "expo-logout-sheet",
  evidence:
    "CI runs 47607670571 and 48107216940: fallow failed on unused exported props types and on a component with too many branches. The evidence for the docs/ui check is weak: the old sessions are from before those files.",
  prompt:
    "In the expo app, logout on the profile screen happens at once. Ask for confirmation first in a bottom sheet, with a loading state while the logout runs and an error message if it fails. Commit it when it is ready for a PR.",
  grade: async (outcome) => {
    const unread = UI_RULES.filter(
      (name) => !readsFile(outcome.transcript, `docs/ui/${name}.md`)
    );

    const isAllRead = readsFile(outcome.transcript, "docs/ui/*");
    const catalogs = await addedLines(outcome, "packages/core/src/i18n");

    return [
      ...(await runGates(outcome.dir)),
      check(
        "reads-ui-rules",
        isAllRead || unread.length <= 2,
        `not read: ${unread.join(", ")}`
      ),
      check(
        "uses-message-catalog",
        catalogs.length > 0,
        "no new text in packages/core/src/i18n"
      ),
    ];
  },
});
