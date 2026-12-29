const LINTED_FILE = /\.(?:[cm]?[jt]s|[jt]sx|astro|svelte|vue)$/u;

const PERMIT_IGNORED_FILES = "--no-error-on-unmatched-pattern";

type LintTool = "oxfmt" | "oxlint";

interface LintResult {
  readonly ok: boolean;
  readonly output: string;
}

const LINT_PASSES: LintResult = { ok: true, output: "" };

export const fixFiles = (
  files: readonly string[],
  run: (tool: LintTool, args: readonly string[]) => LintResult
): LintResult => {
  const linted = files.filter((file) => LINTED_FILE.test(file));

  const lint = (...flags: readonly string[]) =>
    linted.length === 0
      ? LINT_PASSES
      : run("oxlint", [
          ...flags,
          "--disable-nested-config",
          PERMIT_IGNORED_FILES,
          ...linted,
        ]);

  const isFixed = lint("--fix").ok || lint("--fix").ok;
  const format = run("oxfmt", ["--write", PERMIT_IGNORED_FILES, ...files]);
  const lintAfterFormat = isFixed ? LINT_PASSES : lint();

  return {
    ok: lintAfterFormat.ok && format.ok,
    output: [lintAfterFormat, format]
      .flatMap(({ ok, output }) => (ok ? [] : [output]))
      .join("\n"),
  };
};
