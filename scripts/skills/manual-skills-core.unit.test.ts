import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import {
  checkManualSkills,
  isManualSkill,
  withManualFrontmatter,
  withManualPolicy,
} from "./manual-skills-core.ts";

const skillFile = (...frontmatter: string[]) =>
  ["---", ...frontmatter, "---", "", "# Title", "", "---", ""].join("\n");

const AUTOMATIC = skillFile("name: eas-update", "description: Use EAS Update.");

const MANUAL = skillFile(
  "name: eas-update",
  "description: Use EAS Update.",
  "disable-model-invocation: true"
);

const MANUAL_POLICY = "policy:\n  allow_implicit_invocation: false\n";

describe("isManualSkill", () => {
  it.each([
    ["aso-audit", "appeeky/aso-skills", true],
    ["aso-router", "appeeky/aso-skills", false],
    ["expo-ui", "expo/skills", true],
    ["expo-overview", "expo/skills", false],
    ["break-ui", "emilkowalski/skills", true],
    ["modern-web-guidance", "GoogleChrome/modern-web-guidance", true],
    ["javascript-testing-expert", "dubzzz/fast-check", true],
    ["tdd", "mattpocock/skills", false],
  ])("should decide for %s from %s: %s", (name, source, expected) => {
    expect(isManualSkill(name, source)).toBe(expected);
  });
});

describe("withManualFrontmatter", () => {
  it("should add the field at the end of the frontmatter only", () => {
    expect(withManualFrontmatter(AUTOMATIC, "eas-update")).toBe(MANUAL);
  });

  it("should replace a field that keeps the skill automatic", () => {
    const content = skillFile(
      "name: eas-update",
      "disable-model-invocation: false",
      "license: MIT"
    );

    expect(withManualFrontmatter(content, "eas-update")).toBe(
      skillFile(
        "name: eas-update",
        "disable-model-invocation: true",
        "license: MIT"
      )
    );
  });

  it("should name the file that has no frontmatter", () => {
    expect(() => withManualFrontmatter("# Title\n", "eas-update")).toThrow(
      ".agents/skills/eas-update/SKILL.md has no frontmatter"
    );
  });

  test.prop([fc.lorem({ mode: "sentences" })])(
    "should always give the same file when it runs again",
    (description) => {
      const once = withManualFrontmatter(
        skillFile("name: x", "description: >-", `  ${description}`),
        "x"
      );

      expect(withManualFrontmatter(once, "x")).toBe(once);
    }
  );
});

describe("withManualPolicy", () => {
  it("should make a policy when the skill has no Codex file", () => {
    expect(withManualPolicy("")).toBe(MANUAL_POLICY);
  });

  it("should keep the interface of the skill", () => {
    const content = 'interface:\n  display_name: "Expo UI"';

    expect(withManualPolicy(content)).toBe(`${content}\n${MANUAL_POLICY}`);
  });

  it("should replace a policy that allows implicit invocation", () => {
    const content = "policy:\n  allow_implicit_invocation: true\n";

    expect(withManualPolicy(content)).toBe(MANUAL_POLICY);
  });

  it("should add the field to a policy that does not have it", () => {
    const content = "policy:\n  products: [codex]\n";

    expect(withManualPolicy(content)).toBe(
      "policy:\n  allow_implicit_invocation: false\n  products: [codex]\n"
    );
  });

  it.each(["", "interface:\n  a: 1", MANUAL_POLICY])(
    "should give the same file when it runs again on %j",
    (content) => {
      const once = withManualPolicy(content);

      expect(withManualPolicy(once)).toBe(once);
    }
  );
});

describe("checkManualSkills", () => {
  it("should accept a Manual Skill with both fields and an automatic Router Skill", () => {
    const problems = checkManualSkills([
      {
        name: "eas-update",
        source: "expo/skills",
        skill: MANUAL,
        codex: MANUAL_POLICY,
      },
      {
        name: "expo-overview",
        source: "expo/skills",
        skill: AUTOMATIC,
        codex: "",
      },
    ]);

    expect(problems).toStrictEqual([]);
  });

  it("should report a Manual Skill that Claude or Codex can start", () => {
    const problems = checkManualSkills([
      {
        name: "eas-update",
        source: "expo/skills",
        skill: AUTOMATIC,
        codex: MANUAL_POLICY,
      },
      { name: "expo-ui", source: "expo/skills", skill: MANUAL, codex: "" },
    ]);

    expect(problems).toStrictEqual([
      ".agents/skills/eas-update/SKILL.md is a Manual Skill but an agent can start it: run `bun run skills:manual`",
      ".agents/skills/expo-ui/agents/openai.yaml is a Manual Skill but an agent can start it: run `bun run skills:manual`",
    ]);
  });

  it("should report a Router Skill that no agent can start", () => {
    const problems = checkManualSkills([
      {
        name: "aso-router",
        source: "appeeky/aso-skills",
        skill: MANUAL,
        codex: "",
      },
    ]);

    expect(problems).toStrictEqual([
      ".agents/skills/aso-router is a Router Skill, so it must stay automatic: remove `disable-model-invocation` and `allow_implicit_invocation: false`",
    ]);
  });
});
