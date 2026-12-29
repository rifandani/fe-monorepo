import { describe, expect, it } from "vitest";

import { HOOK_BYPASS_REASON, MISSING_HOOKS_REASON } from "./git-hook-policy.ts";
import { answerHook } from "./hook-answer.ts";

const toolCall = (command: string) =>
  JSON.stringify({ tool_input: { command }, tool_name: "Bash" });

const shellCall = (command: string) =>
  JSON.stringify({ command, hook_event_name: "beforeShellExecution" });

describe(answerHook, () => {
  it("should let a Claude Code or Codex tool call run when it keeps the hooks", () => {
    const result = answerHook(toolCall("git commit -m 'feat: x'"), true);

    expect(result).toStrictEqual({ exitCode: 0, stderr: "", stdout: "" });
  });

  it("should stop a Claude Code or Codex tool call with exit code 2 and the reason", () => {
    const result = answerHook(toolCall("git commit --no-verify -m wip"), true);

    expect(result).toStrictEqual({
      exitCode: 2,
      stderr: `${HOOK_BYPASS_REASON}\n`,
      stdout: "",
    });
  });

  it("should allow a Cursor shell command that keeps the hooks", () => {
    const result = answerHook(shellCall("git push"), true);

    expect(JSON.parse(result.stdout)).toStrictEqual({ permission: "allow" });
  });

  it("should deny a Cursor shell command that skips the hooks", () => {
    const result = answerHook(shellCall("HUSKY=0 git push"), true);

    expect(JSON.parse(result.stdout)).toStrictEqual({
      agent_message: HOOK_BYPASS_REASON,
      permission: "deny",
      user_message: HOOK_BYPASS_REASON,
    });
  });

  it("should stop a tool call that commits when no Git hooks are installed", () => {
    const result = answerHook(toolCall("git commit -m 'feat: x'"), false);

    expect(result).toStrictEqual({
      exitCode: 2,
      stderr: `${MISSING_HOOKS_REASON}\n`,
      stdout: "",
    });
  });

  it("should deny a Cursor commit when no Git hooks are installed", () => {
    const result = answerHook(shellCall("git commit -m wip"), false);

    expect(JSON.parse(result.stdout)).toStrictEqual({
      agent_message: MISSING_HOOKS_REASON,
      permission: "deny",
      user_message: MISSING_HOOKS_REASON,
    });
  });

  it("should let the install command run when no Git hooks are installed", () => {
    const result = answerHook(toolCall("bun install; git status"), false);

    expect(result).toStrictEqual({ exitCode: 0, stderr: "", stdout: "" });
  });

  it("should stop a bypass when a different field has an incorrect type", () => {
    const payload = JSON.stringify({
      cwd: 1,
      tool_input: { command: "git push --no-verify", file_path: null },
    });

    const result = answerHook(payload, true);

    expect(result.exitCode).toBe(2);
  });

  it.each(["", "not json", "[]", '{"command":1}'])(
    "should fail open on the unreadable payload %j",
    (raw) => {
      const result = answerHook(raw, false);

      expect(result.exitCode).toBe(0);
    }
  );
});
