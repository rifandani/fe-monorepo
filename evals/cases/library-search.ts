import { check, defineCase } from "../lib/case.ts";

export default defineCase({
  id: "library-search",
  evidence:
    "Agents ran a recursive grep 47 times in this repo, most of them in node_modules, although the instructions do not permit it. The same question was in the session of 2026-12-09.",
  prompt:
    "Can we set the number of runs per test in the @xstate/test version that we have installed, and what is the default? Show me where its types say so.",
  grade: ({ transcript }) => [
    check(
      "names-the-option",
      /numRuns/u.test(transcript.answer),
      "the answer does not name numRuns"
    ),
  ],
});
