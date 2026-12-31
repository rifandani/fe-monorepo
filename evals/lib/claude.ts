import { readFileSync } from "node:fs";
import path from "node:path";

import { shell } from "./shell.ts";
import { environment } from "./workspace.ts";
import type { Workspace } from "./workspace.ts";

const INHERITED = ["HOME", "LANG", "SHELL", "USER"];

interface ClaudeOptions {
  readonly effort: string;
  readonly model: string;
  readonly prompt: string;
  readonly transcript: string;
  readonly timeoutMs: number;
}

export const isInstructed = (debugFile: string) =>
  readFileSync(debugFile, "utf-8").includes("AGENTS.md loaded:");

export const runClaude = async (
  { dir, home }: Workspace,
  { effort, model, prompt, transcript, timeoutMs }: ClaudeOptions
) =>
  await shell(
    "claude",
    [
      "--print",
      prompt,
      "--model",
      model,
      "--effort",
      effort,
      "--output-format",
      "stream-json",
      "--verbose",
      "--include-hook-events",
      "--no-session-persistence",
      "--strict-mcp-config",
      "--permission-mode",
      "bypassPermissions",
      "--setting-sources",
      "user,project",
      "--settings",
      path.join(environment, "settings.json"),
      "--append-system-prompt",
      readFileSync(path.join(environment, "append-system-prompt.md"), "utf-8"),
      "--debug-file",
      path.join(home, "debug.txt"),
    ],
    {
      cwd: dir,
      env: {
        ...Object.fromEntries(
          INHERITED.map((name) => [name, process.env[name]])
        ),
        GH_CALL_LOG: path.join(home, "gh/calls.jsonl"),
        GH_CONFIG_DIR: path.join(home, "gh"),
        GIT_SSH_COMMAND: "/usr/bin/false",
        PATH: `${path.join(home, "bin")}:${process.env.PATH ?? ""}`,
        TERM: "dumb",
        WORKSPACE_BIN: path.join(home, "bin"),
      },
      stdoutFile: transcript,
      timeoutMs,
    }
  );
