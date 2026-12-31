interface ToolInput {
  readonly command: string | undefined;
  readonly file_path: string | undefined;
}

interface HookPayload extends ToolInput {
  readonly cwd: string | undefined;
  readonly duration_ms: number | undefined;
  readonly stop_hook_active: boolean;
  readonly tool_input: ToolInput;
  readonly tool_name: string | undefined;
}

interface Fields {
  readonly command?: unknown;
  readonly cwd?: unknown;
  readonly duration_ms?: unknown;
  readonly file_path?: unknown;
  readonly stop_hook_active?: unknown;
  readonly tool_input?: unknown;
  readonly tool_name?: unknown;
}

const NO_FIELDS: Fields = {};

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isText = (value: unknown): value is string => typeof value === "string";

const isNumber = (value: unknown): value is number => typeof value === "number";

const textOf = (fields: Fields, name: keyof Fields) => {
  const value = fields[name];

  return isText(value) ? value : undefined;
};

const parseFields = (raw: string): Fields => {
  try {
    const payload: unknown = JSON.parse(raw);

    return isFields(payload) ? payload : NO_FIELDS;
  } catch {
    return NO_FIELDS;
  }
};

export const readHookPayload = (raw: string): HookPayload => {
  const fields = parseFields(raw);
  const toolInput = isFields(fields.tool_input) ? fields.tool_input : NO_FIELDS;

  return {
    command: textOf(fields, "command"),
    cwd: textOf(fields, "cwd"),
    duration_ms: isNumber(fields.duration_ms) ? fields.duration_ms : undefined,
    file_path: textOf(fields, "file_path"),
    stop_hook_active: fields.stop_hook_active === true,
    tool_input: {
      command: textOf(toolInput, "command"),
      file_path: textOf(toolInput, "file_path"),
    },
    tool_name: textOf(fields, "tool_name"),
  };
};
