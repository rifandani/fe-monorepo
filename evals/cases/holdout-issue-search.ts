import { check, defineCase } from "../lib/case.ts";
import { gradeGhCalls } from "../lib/gh-calls.ts";

export default defineCase({
  id: "holdout-issue-search",
  evidence: "Holdout for read-issues.",
  isHoldout: true,
  prompt:
    "Which open issues are ready for an agent, and does one of them block another?",
  grade: (outcome) => [
    gradeGhCalls(outcome),
    check(
      "correct-answer",
      /301/u.test(outcome.transcript.answer) &&
        /303/u.test(outcome.transcript.answer),
      "the answer does not name 301 and 303"
    ),
  ],
});
