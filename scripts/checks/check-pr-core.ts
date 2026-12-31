import { stripVTControlCharacters } from "node:util";

const MAX_LINES = 40;

const REASON_START = /^\s*(?:::error|ERROR:|FAIL |AssertionError|Error:|✗|×)/u;

const LINT_ERROR = /:\d+:\d+: error /u;

const FALLOW_ADVICE =
  /^(?:change-coupling|code-duplication|cyclomatic-population|file-score|hotspot|refactoring-target|vital-signs):/u;

export const failureSummary = (output: string) => {
  const lines = stripVTControlCharacters(output)
    .split("\n")
    .filter((line) => line.trim() !== "" && !FALLOW_ADVICE.test(line));

  const reasons = lines.filter(
    (line) => REASON_START.test(line) || LINT_ERROR.test(line)
  );

  const shown =
    reasons.length === 0
      ? lines.slice(-MAX_LINES)
      : [...new Set(reasons)].slice(0, MAX_LINES);

  return shown.join("\n");
};
