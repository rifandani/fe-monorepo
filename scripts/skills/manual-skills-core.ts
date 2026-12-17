const MANUAL_FIELD = "disable-model-invocation: true";
const MANUAL_POLICY = "  allow_implicit_invocation: false";

const frontmatterPattern = /^---\n(?<fields>[\s\S]*?)\n---\n/u;
const manualFieldPattern = /^disable-model-invocation:.*$/mu;
const policyPattern = /^policy:[ \t]*$/mu;
const policyFieldPattern = /^[ \t]+allow_implicit_invocation:.*$/mu;

const routerBySource: ReadonlyMap<string, string | undefined> = new Map([
  ["GoogleChrome/modern-web-guidance", undefined],
  ["appeeky/aso-skills", "aso-router"],
  ["dubzzz/fast-check", undefined],
  ["emilkowalski/skills", undefined],
  ["expo/skills", "expo-overview"],
]);

interface InstalledSkill {
  readonly name: string;
  readonly source: string;
  readonly skill: string;
  readonly codex: string;
}

const isRouterSkill = (name: string, source: string) =>
  routerBySource.get(source) === name;

export const isManualSkill = (name: string, source: string) =>
  routerBySource.has(source) && !isRouterSkill(name, source);

export const withManualFrontmatter = (
  content: string,
  name: string
): string => {
  const fields = frontmatterPattern.exec(content)?.groups?.fields;

  if (fields === undefined) {
    throw new Error(
      `.agents/skills/${name}/SKILL.md has no frontmatter: start the file with a \`---\` block that has a name and a description`
    );
  }

  const manualFields = manualFieldPattern.test(fields)
    ? fields.replace(manualFieldPattern, MANUAL_FIELD)
    : `${fields}\n${MANUAL_FIELD}`;

  return content.replace(
    frontmatterPattern,
    () => `---\n${manualFields}\n---\n`
  );
};

export const withManualPolicy = (content: string): string => {
  if (policyFieldPattern.test(content)) {
    return content.replace(policyFieldPattern, MANUAL_POLICY);
  }

  if (policyPattern.test(content)) {
    return content.replace(policyPattern, `policy:\n${MANUAL_POLICY}`);
  }

  const separator = content === "" || content.endsWith("\n") ? "" : "\n";

  return `${content}${separator}policy:\n${MANUAL_POLICY}\n`;
};

const startableMessage = (name: string, file: string) =>
  `.agents/skills/${name}/${file} is a Manual Skill but an agent can start it: run \`bun run skills:manual\``;

const checkManual = ({ name, skill, codex }: InstalledSkill) => [
  ...(withManualFrontmatter(skill, name) === skill
    ? []
    : [startableMessage(name, "SKILL.md")]),
  ...(withManualPolicy(codex) === codex
    ? []
    : [startableMessage(name, "agents/openai.yaml")]),
];

const checkRouter = ({ name, skill, codex }: InstalledSkill) =>
  withManualFrontmatter(skill, name) === skill ||
  withManualPolicy(codex) === codex
    ? [
        `.agents/skills/${name} is a Router Skill, so it must stay automatic: remove \`disable-model-invocation\` and \`allow_implicit_invocation: false\``,
      ]
    : [];

export const checkManualSkills = (
  skills: readonly InstalledSkill[]
): string[] =>
  skills.flatMap((installed) => {
    if (isManualSkill(installed.name, installed.source)) {
      return checkManual(installed);
    }

    return isRouterSkill(installed.name, installed.source)
      ? checkRouter(installed)
      : [];
  });
