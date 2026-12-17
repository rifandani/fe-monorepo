import type { DocProblem } from "./check-docs-core.ts";

interface PackageScripts {
  readonly dir: string;
  readonly name: string;
  readonly scripts: Readonly<Record<string, string>>;
}

const FIX = "Write the name of a script that exists";

const bunCommands = new Set([
  "a",
  "add",
  "audit",
  "build",
  "c",
  "ci",
  "completions",
  "create",
  "exec",
  "feedback",
  "i",
  "info",
  "init",
  "install",
  "link",
  "outdated",
  "patch",
  "pm",
  "publish",
  "remove",
  "repl",
  "rm",
  "test",
  "unlink",
  "update",
  "upgrade",
  "why",
  "x",
]);

const codeSpanPattern = /`(?<code>[^`]+)`/gu;

const commandPattern =
  /(?:^|[`;&|(])\s*(?:\$\s+)?(?:[A-Z_][A-Z0-9_]*=\S*\s+)*(?<command>bun\s+(?<run>run\s+)?(?<script>(?!run\s)[a-z][\w:.-]*)(?:\s+(?<next>[a-z][\w:.-]*))?)(?![\w/:.-])/gu;

const workspaceFilterPattern = /--filter (?<name>\S+)$/u;
const filePattern = /\.[cm]?[jt]sx?$/u;

const hasScript = (owner: PackageScripts, script: string) =>
  Object.hasOwn(owner.scripts, script);

const manifest = ({ dir }: PackageScripts) =>
  dir === "" ? "package.json" : `${dir}/package.json`;

const shortcutTarget = (
  script: string,
  packages: readonly PackageScripts[]
): PackageScripts | undefined => {
  const root = packages.find(({ dir }) => dir === "");
  const body = root?.scripts[script] ?? "";
  const name = workspaceFilterPattern.exec(body)?.groups?.name;

  return packages.find((owner) => owner.name === name);
};

const missingScriptMessage = (
  groups: Readonly<Record<string, string | undefined>>,
  owners: readonly PackageScripts[],
  packages: readonly PackageScripts[]
): string | undefined => {
  const { command = "", run, script = "", next } = groups;
  const target = shortcutTarget(script, packages);

  if (target !== undefined) {
    return next === undefined || hasScript(target, next)
      ? undefined
      : `"${command}": no script "${next}" in ${manifest(target)}. ${FIX}`;
  }

  const namesNoScript =
    filePattern.test(script) || (run === undefined && bunCommands.has(script));

  if (namesNoScript || owners.some((owner) => hasScript(owner, script))) {
    return undefined;
  }

  const shown = `bun ${run === undefined ? "" : "run "}${script}`;

  return `"${shown}": no script "${script}" in ${owners.map(manifest).join(" or ")}. ${FIX}`;
};

export const checkScriptNames = (
  file: string,
  content: string,
  packages: readonly PackageScripts[]
): DocProblem[] => {
  const owners = packages
    .filter(({ dir }) => dir === "" || file.startsWith(`${dir}/`))
    .toSorted((left, right) => right.dir.length - left.dir.length);

  let inFence = false;

  return content.split("\n").flatMap((line, index) => {
    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;

      return [];
    }

    const code = inFence
      ? [line]
      : [...line.matchAll(codeSpanPattern)].map(
          (match) => match.groups?.code ?? ""
        );

    return code
      .flatMap((text) => [...text.matchAll(commandPattern)])
      .flatMap((match) => {
        const message = missingScriptMessage(match.groups ?? {}, owners, packages);

        return message === undefined
          ? []
          : [{ file, line: index + 1, message }];
      });
  });
};
