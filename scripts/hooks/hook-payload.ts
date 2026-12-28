interface ToolInput {
  readonly command?: string;
  readonly file_path?: string;
}

interface HookPayload extends ToolInput {
  readonly cwd?: string;
  readonly duration_ms?: number;
  readonly tool_input?: ToolInput;
  readonly tool_name?: string;
}

interface Fields {
  readonly command?: unknown;
  readonly cwd?: unknown;
  readonly duration_ms?: unknown;
  readonly file_path?: unknown;
  readonly tool_input?: unknown;
  readonly tool_name?: unknown;
}

const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isOptionalString = (value: unknown): value is string | undefined =>
  value === undefined || typeof value === "string";

const isToolInput = (value: unknown): value is ToolInput =>
  isObject(value) &&
  isOptionalString(value.command) &&
  isOptionalString(value.file_path);

const isHookPayload = (value: unknown): value is HookPayload =>
  isObject(value) &&
  isOptionalString(value.command) &&
  isOptionalString(value.file_path) &&
  isOptionalString(value.cwd) &&
  isOptionalString(value.tool_name) &&
  (value.duration_ms === undefined || Number.isFinite(value.duration_ms)) &&
  (value.tool_input === undefined || isToolInput(value.tool_input));

export const readHookPayload = (raw: string): HookPayload | undefined => {
  try {
    const payload: unknown = JSON.parse(raw);

    return isHookPayload(payload) ? payload : undefined;
  } catch {
    return undefined;
  }
};
