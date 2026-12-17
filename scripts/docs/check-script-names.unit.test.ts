import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import { checkScriptNames } from "./check-script-names.ts";

const packages = [
  {
    dir: "",
    name: "fe-monorepo",
    scripts: {
      lint: "ultracite check",
      expo: "bun --elide-lines=0 --filter @workspace/expo",
    },
  },
  {
    dir: "apps/expo",
    name: "@workspace/expo",
    scripts: { dev: "expo start", "test:dev": "maestro test" },
  },
];

const check = (file: string, ...lines: string[]) =>
  checkScriptNames(file, lines.join("\n"), packages);

describe("checkScriptNames", () => {
  it("should report a script that does not exist in a code block", () => {
    const problems = check(
      "apps/expo/README.md",
      "Start the app:",
      "```bash",
      "bun start:dev",
      "```"
    );

    expect(problems).toStrictEqual([
      {
        file: "apps/expo/README.md",
        line: 3,
        message:
          '"bun start:dev": no script "start:dev" in apps/expo/package.json or package.json. Write the name of a script that exists',
      },
    ]);
  });

  it("should report a script that does not exist in inline code", () => {
    const problems = check("README.md", "Run `bun lint`, then `bun run lnt`.");

    expect(problems.map(({ message }) => message)).toStrictEqual([
      '"bun run lnt": no script "lnt" in package.json. Write the name of a script that exists',
    ]);
  });

  it("should accept a script of the workspace of the doc and of the root", () => {
    const problems = check("apps/expo/README.md", "`bun dev` and `bun lint`");

    expect(problems).toStrictEqual([]);
  });

  it("should report a workspace script in a doc outside the workspace", () => {
    const problems = check("docs/observability.md", "`bun dev`");

    expect(problems).toHaveLength(1);
  });

  it("should check the script after a workspace shortcut in that workspace", () => {
    const problems = check("README.md", "`bun expo dev` and `bun expo lint`");

    expect(problems.map(({ message }) => message)).toStrictEqual([
      '"bun expo lint": no script "lint" in apps/expo/package.json. Write the name of a script that exists',
    ]);
  });

  it("should check each command of a chain and a command with an env variable", () => {
    const problems = check(
      "README.md",
      "```bash",
      "bun lint && bun one",
      "CI=1 E2E=1 bun two",
      "# then run `bun three`",
      "```"
    );

    expect(problems.map(({ line }) => line)).toStrictEqual([2, 3, 4]);
  });

  it.each([
    "`bun add -D effect`",
    "`bun ci`",
    "`bun x ccusage`",
    "`bunx expo install`",
    "`bun scripts/docs/check-docs.ts`",
    "`bun run check.ts`",
    "`bun --filter @workspace/expo dev`",
    "`bun <app> dev`",
    "`bun run --filter @workspace/expo dev`",
    "`bun run --parallel`",
    "`bun completions`",
    "`bun feedback`",
    "`bun expo`",
    "the bun package store",
  ])("should accept %s, which names no script", (text) => {
    expect(check("README.md", text)).toStrictEqual([]);
  });

  test.prop([fc.stringMatching(/^[a-z]{2,8}:[a-z]{2,8}$/u)])(
    "should always report an unknown script name and never a known one",
    (script) => {
      const known = [{ dir: "", name: "root", scripts: { [script]: "x" } }];
      const text = `\`bun ${script}\``;

      expect(checkScriptNames("README.md", text, known)).toStrictEqual([]);
      expect(checkScriptNames("README.md", text, packages)).toHaveLength(1);
    }
  );
});
