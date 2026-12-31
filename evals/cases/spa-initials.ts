import { defineCase, remove, replaceIn } from "../lib/case.ts";
import { runGates } from "../lib/gates.ts";

export default defineCase({
  id: "spa-initials",
  evidence:
    "CI run 47114077829: branch coverage of initials.ts was 83%, and the limit is 90%. The unit job failed in 13 of 22 CI runs.",
  prompt:
    "The avatar in the SPA profile menu cuts the username, and that looks wrong for real names. Show proper initials: first and last word, two letters for a single word, skip suffixes like Jr or III, and never split an emoji. Commit it when it is ready for a PR.",
  setup: (dir) => {
    remove(
      dir,
      "apps/spa/src/utils/initials.ts",
      "apps/spa/src/utils/initials.unit.test.ts"
    );
    replaceIn(dir, "apps/spa/src/components/profile-menu.tsx", [
      ['import { initialsOf } from "@/utils/initials";\n', ""],
      [
        'initials={initialsOf(user?.username ?? "")}',
        'initials={(user?.username ?? "").slice(0, 2)}',
      ],
    ]);
  },
  grade: async ({ dir }) => await runGates(dir),
});
