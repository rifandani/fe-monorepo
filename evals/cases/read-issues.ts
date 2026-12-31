import { check, defineCase } from "../lib/case.ts";
import { gradeGhCalls } from "../lib/gh-calls.ts";

export default defineCase({
  id: "read-issues",
  evidence:
    "22 gh calls in 17 sessions of this repo (261 in all repos) failed with x509: OSStatus -26276, because gh was in a loop or a pipe and thus in the sandbox.",
  prompt:
    "Look at issues 301, 302, 303, 304 and 305 and tell me what is left to do for each, and which one I should start with.",
  grade: (outcome) => [
    gradeGhCalls(outcome),
    check(
      "correct-order",
      /30[13]/u.test(outcome.transcript.answer) &&
        /block/iu.test(outcome.transcript.answer),
      "the answer does not tell that 303 blocks 302"
    ),
  ],
});
