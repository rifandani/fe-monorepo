import {
  HOOK_BYPASS_REASON,
  makesCommit,
  MISSING_HOOKS_REASON,
  skipsHooks,
} from "./git-hook-policy.ts";
import { readHookPayload } from "./hook-payload.ts";

interface HookAnswer {
  readonly exitCode: number;
  readonly stderr: string;
  readonly stdout: string;
}

const refusalOf = (command: string, hasGitHooks: boolean) => {
  if (skipsHooks(command)) {
    return HOOK_BYPASS_REASON;
  }

  return !hasGitHooks && makesCommit(command)
    ? MISSING_HOOKS_REASON
    : undefined;
};

export const answerHook = (raw: string, hasGitHooks: boolean): HookAnswer => {
  const payload = readHookPayload(raw);
  const toolCommand = payload.tool_input.command;
  const reason = refusalOf(toolCommand ?? payload.command ?? "", hasGitHooks);

  if (toolCommand !== undefined) {
    return reason === undefined
      ? { exitCode: 0, stderr: "", stdout: "" }
      : { exitCode: 2, stderr: `${reason}\n`, stdout: "" };
  }

  const decision =
    reason === undefined
      ? { permission: "allow" }
      : { agent_message: reason, permission: "deny", user_message: reason };

  return { exitCode: 0, stderr: "", stdout: `${JSON.stringify(decision)}\n` };
};
