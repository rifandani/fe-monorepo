import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import {
  checkLength,
  checkMarkdown,
  checkSkillLayout,
  isCheckedDoc,
} from "./check-docs-core.ts";

const existsOnly =
  (...paths: string[]) =>
  (repoPath: string) =>
    paths.includes(repoPath);

const ADR = "docs/adr/0008-property-tests-use-fast-check.md";

const words = (count: number) => "word ".repeat(count);

describe(checkLength, () => {
  it.each(["docs/test/pwa-checks.md", "apps/spa/docs/seo.md"])(
    "should report a guide that is longer than the limit: %s",
    (file) => {
      expect(checkLength(file, words(300))).toStrictEqual([]);
      expect(checkLength(file, words(301))[0]?.message).toContain(
        "301 words, limit 300"
      );
    }
  );

  it.each([
    "AGENTS.md",
    "apps/expo/README.md",
    "docs/GLOSSARY.md",
    "docs/adr/0013-the-testing-ladder.md",
    "apps/spa/docs/adr/0001-local-dev-feature-flags.md",
  ])("should not limit a doc that is not a guide: %s", (file) => {
    expect(checkLength(file, words(5000))).toStrictEqual([]);
  });

  it("should let a guide that was long before the limit stay, but not grow", () => {
    const file = "docs/test/spec-checks.md";

    expect(checkLength(file, words(810))).toStrictEqual([]);
    expect(checkLength(file, words(811))).toHaveLength(1);
  });
});

describe("checkMarkdown", () => {
  it("should accept a link to an ADR file with the same number", () => {
    const content = `See [ADR-0008](./adr/0008-property-tests-use-fast-check.md).`;

    const problems = checkMarkdown("docs/GLOSSARY.md", content, existsOnly(ADR));

    expect(problems).toStrictEqual([]);
  });

  it("should report a link whose target does not exist", () => {
    const content = `See [ADR-0019](./adr/0019-spec-checks-use-everystate.md).`;

    const problems = checkMarkdown("docs/GLOSSARY.md", content, existsOnly(ADR));

    expect(problems.map((problem) => problem.line)).toStrictEqual([1]);
  });

  it("should report a link whose ADR number differs from the target file", () => {
    const content = `See [ADR-0009](./adr/0008-property-tests-use-fast-check.md).`;

    const problems = checkMarkdown("docs/GLOSSARY.md", content, existsOnly(ADR));

    expect(problems[0]?.message).toContain("ADR-0009");
  });

  it("should report a bare ADR number in prose", () => {
    const content = "Use a Property Test (ADR-0008).";

    const problems = checkMarkdown("docs/test/x.md", content, existsOnly(ADR));

    expect(problems[0]?.message).toContain("bare ADR-0008");
  });

  it("should report a bare ADR number in a table cell of an ADR", () => {
    const content = "| An edge value | 4 Property Test | 0009 |";

    const problems = checkMarkdown(
      "docs/adr/0013-the-testing-ladder.md",
      content,
      existsOnly(ADR)
    );

    expect(problems).toHaveLength(1);
  });

  it("should ignore links and ADR numbers inside code", () => {
    const content = [
      "Write `ADR-0042` and `[x](missing.md)` in code.",
      "```",
      "[y](missing.md) ADR-0042",
      "```",
    ].join("\n");

    const problems = checkMarkdown("AGENTS.md", content, existsOnly());

    expect(problems).toStrictEqual([]);
  });

  it("should report a maple query recipe that has no org filter", () => {
    const content = [
      "```bash",
      'maple query "SELECT count() FROM traces"',
      'maple query "SELECT count() FROM traces WHERE \\$__orgFilter"',
      "```",
    ].join("\n");

    const problems = checkMarkdown("docs/x.md", content, existsOnly());

    expect(problems.map((problem) => problem.line)).toStrictEqual([2]);
  });

  test.prop([fc.webUrl()])(
    "should never check the target of an external link",
    (url) => {
      const content = `[site](${url})`;

      const problems = checkMarkdown("README.md", content, existsOnly());

      expect(problems).toStrictEqual([]);
    }
  );

  test.prop([fc.integer({ min: 0, max: 9999 })])(
    "should always report a bare ADR number on the line where it is",
    (lineIndex) => {
      const content = `${"\n".repeat(lineIndex)}See ADR-0001.`;

      const problems = checkMarkdown("docs/x.md", content, existsOnly());

      expect(problems.map((problem) => problem.line)).toStrictEqual([
        lineIndex + 1,
      ]);
    }
  );
});

describe("isCheckedDoc", () => {
  it("should check repo docs and skip changelogs, vendored repos and dot folders", () => {
    const files = [
      "docs/adr/0001-unit-tests-are-pure-module-logic.md",
      "apps/spa/CHANGELOG.md",
      "repos/effect/README.md",
      ".agents/skills/gh/SKILL.md",
      "apps/spa/node_modules/x/README.md",
      "packages/core/src/schemas.ts",
    ];

    const checked = files.filter(isCheckedDoc);

    expect(checked).toStrictEqual([
      "docs/adr/0001-unit-tests-are-pure-module-logic.md",
    ]);
  });
});

describe("checkSkillLayout", () => {
  it("should accept one source per skill with a relative Claude symlink", () => {
    const layout = {
      agentsSkills: ["gh"],
      lockedSkills: ["gh"],
      claudeSkillLinks: new Map([["gh", "../../.agents/skills/gh"]]),
    };

    const problems = checkSkillLayout(layout);

    expect(problems).toStrictEqual([]);
  });

  it("should accept a copied skill folder in .claude/skills", () => {
    const layout = {
      agentsSkills: ["impeccable"],
      lockedSkills: ["impeccable"],
      claudeSkillLinks: new Map([["impeccable", undefined]]),
    };

    const problems = checkSkillLayout(layout);

    expect(problems).toStrictEqual([]);
  });

  it("should report a Claude symlink that points away from the source", () => {
    const layout = {
      agentsSkills: ["gh"],
      lockedSkills: ["gh"],
      claudeSkillLinks: new Map([["gh", "../../.cursor/skills/gh"]]),
    };

    const problems = checkSkillLayout(layout);

    expect(problems).toHaveLength(1);
  });

  it("should report a source skill with no Claude entry", () => {
    const layout = {
      agentsSkills: ["gh"],
      lockedSkills: ["gh"],
      claudeSkillLinks: new Map<string, string | undefined>(),
    };

    const problems = checkSkillLayout(layout);

    expect(problems).toHaveLength(1);
  });

  it("should report a locked skill with no source and a link with no source", () => {
    const layout = {
      agentsSkills: [],
      lockedSkills: ["fallow"],
      claudeSkillLinks: new Map([["wt", "../../.agents/skills/wt"]]),
    };

    const problems = checkSkillLayout(layout);

    expect(problems).toHaveLength(2);
  });
});
