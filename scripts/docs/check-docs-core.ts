import path from "node:path";

export interface DocProblem {
  readonly file: string;
  readonly line: number;
  readonly message: string;
}

const linkPattern = /\[(?<text>[^\]]*)\]\((?<target>[^)\s]+)\)/gu;
const adrNumberPattern = /\bADR-(?<number>\d{4})\b/gu;
const bareTableAdrPattern = /\|\s*\d{4}(?:,\s*\d{4})*\s*\|/u;
const adrFilePattern = /(?:^|\/)(?<number>\d{4})-[^/]+\.md$/u;

const isExternal = (target: string) =>
  /^[a-z][a-z0-9+.-]*:/iu.test(target) || target.startsWith("#");

const stripCode = (line: string) => line.replaceAll(/`[^`]*`/gu, "``");

const resolveTarget = (file: string, target: string) => {
  const [withoutAnchor = ""] = target.split("#");
  const decoded = decodeURIComponent(withoutAnchor);

  return path.posix.normalize(
    path.posix.join(path.posix.dirname(file), decoded)
  );
};

type LineProblem = (message: string) => DocProblem;

const checkLinks = (
  file: string,
  text: string,
  problem: LineProblem,
  exists: (repoPath: string) => boolean
) => {
  const problems: DocProblem[] = [];
  const spans: [number, number][] = [];

  for (const match of text.matchAll(linkPattern)) {
    const { text: linkText = "", target = "" } = match.groups ?? {};
    spans.push([match.index, match.index + match[0].length]);

    if (isExternal(target)) {
      continue;
    }

    const resolved = resolveTarget(file, target);
    const textNumber = /ADR-(?<n>\d{4})/u.exec(linkText)?.groups?.n;
    const fileNumber = adrFilePattern.exec(resolved)?.groups?.number;

    if (!exists(resolved)) {
      problems.push(
        problem(
          `link target "${target}" does not exist (resolved to ${resolved})`
        )
      );
    } else if (textNumber !== undefined && textNumber !== fileNumber) {
      problems.push(
        problem(`link text says ADR-${textNumber} but points to ${resolved}`)
      );
    }
  }

  return { problems, spans };
};

const checkBareAdrs = (
  text: string,
  spans: readonly [number, number][],
  problem: LineProblem
) =>
  [...text.matchAll(adrNumberPattern)].flatMap((match) =>
    spans.some(([start, end]) => match.index >= start && match.index < end)
      ? []
      : [
          problem(
            `bare ADR-${match.groups?.number ?? ""}: write it as a link to the ADR file, so a renumbering breaks the check and not the reader`
          ),
        ]
  );

const checkAdrTable = (file: string, text: string, problem: LineProblem) =>
  /\/adr\/[^/]+\.md$/u.test(file) && bareTableAdrPattern.test(text)
    ? [
        problem(
          "bare ADR number in a table cell: write it as a link to the ADR file"
        ),
      ]
    : [];

const checkLine = (
  file: string,
  line: string,
  lineNumber: number,
  exists: (repoPath: string) => boolean
): DocProblem[] => {
  const text = stripCode(line);

  const problem: LineProblem = (message) => ({
    file,
    line: lineNumber,
    message,
  });

  const links = checkLinks(file, text, problem, exists);

  return [
    ...links.problems,
    ...checkBareAdrs(text, links.spans, problem),
    ...checkAdrTable(file, text, problem),
  ];
};

const mapleQueryPattern = /\bmaple query\s+["']/u;

const checkMapleQuery = (
  file: string,
  text: string,
  lineNumber: number
): DocProblem[] =>
  mapleQueryPattern.test(text) && !text.includes("$__orgFilter")
    ? [
        {
          file,
          line: lineNumber,
          message:
            "`maple query` without `$__orgFilter`: Maple refuses the query. Add `WHERE \\$__orgFilter`",
        },
      ]
    : [];

export const checkMarkdown = (
  file: string,
  content: string,
  exists: (repoPath: string) => boolean
): DocProblem[] => {
  let inFence = false;

  return content.split("\n").flatMap((line, index) => {
    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;

      return [];
    }

    return inFence
      ? checkMapleQuery(file, line, index + 1)
      : checkLine(file, line, index + 1, exists);
  });
};

const GUIDE = /(?:^|\/)docs\/(?!(?:.+\/)?adr\/|GLOSSARY\.md$).+\.md$/u;

const MAX_GUIDE_WORDS = 300;

const LONG_GUIDES: ReadonlyMap<string, number> = new Map([
  ["docs/agents/issue-tracker.md", 328],
  ["docs/observability.md", 1189],
  ["docs/security/dast.md", 748],
  ["docs/test/model-tests.md", 813],
  ["docs/test/spec-checks.md", 810],
]);

export const checkLength = (file: string, content: string): DocProblem[] => {
  const words = content.split(/\s+/u).filter(Boolean).length;
  const limit = LONG_GUIDES.get(file) ?? MAX_GUIDE_WORDS;

  return !GUIDE.test(file) || words <= limit
    ? []
    : [
        {
          file,
          line: 1,
          message: `${String(words)} words, limit ${String(limit)}: keep the command, what each failure means, and what to do. Remove how the code works`,
        },
      ];
};

export const isCheckedDoc = (file: string) =>
  file.endsWith(".md") &&
  !file.endsWith("CHANGELOG.md") &&
  !file
    .split("/")
    .some(
      (segment, index) =>
        segment === "node_modules" ||
        (index === 0 && (segment === "repos" || segment.startsWith(".")))
    );

interface SkillLayout {
  readonly agentsSkills: readonly string[];
  readonly lockedSkills: readonly string[];
  readonly claudeSkillLinks: ReadonlyMap<string, string | undefined>;
}

export const checkSkillLayout = (layout: SkillLayout): string[] => {
  const problems: string[] = [];
  const present = new Set(layout.agentsSkills);

  for (const skill of layout.lockedSkills) {
    if (!present.has(skill)) {
      problems.push(
        `skills-lock.json lists "${skill}" but .agents/skills/${skill} does not exist`
      );
    }
  }

  for (const skill of layout.agentsSkills) {
    const link = layout.claudeSkillLinks.get(skill);
    const expected = `../../.agents/skills/${skill}`;

    if (!layout.claudeSkillLinks.has(skill)) {
      problems.push(
        `.agents/skills/${skill} has no .claude/skills/${skill} (symlink to ${expected} or a copy)`
      );
    } else if (link !== undefined && link !== expected) {
      problems.push(
        `.claude/skills/${skill} is a symlink to ${link}; point it to ${expected} or use a copy`
      );
    }
  }

  for (const skill of layout.claudeSkillLinks.keys()) {
    if (!present.has(skill)) {
      problems.push(
        `.claude/skills/${skill} has no source in .agents/skills/${skill}`
      );
    }
  }

  return problems;
};
