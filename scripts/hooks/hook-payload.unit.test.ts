import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import { readHookPayload } from "./hook-payload.ts";

const EMPTY = {
  command: undefined,
  cwd: undefined,
  duration_ms: undefined,
  file_path: undefined,
  stop_hook_active: false,
  tool_input: { command: undefined, file_path: undefined },
  tool_name: undefined,
};

const notText = fc.oneof(
  fc.boolean(),
  fc.integer(),
  fc.constant(null),
  fc.array(fc.jsonValue()),
  fc.dictionary(fc.string(), fc.jsonValue())
);

describe("readHookPayload", () => {
  test.prop([
    fc.record({
      command: fc.string(),
      cwd: fc.string(),
      duration_ms: fc.nat(),
      file_path: fc.string(),
      stop_hook_active: fc.boolean(),
      tool_input: fc.record({ command: fc.string(), file_path: fc.string() }),
      tool_name: fc.string(),
    }),
  ])("should read each field of a correct payload", (payload) => {
    expect(readHookPayload(JSON.stringify(payload))).toEqual(payload);
  });

  test.prop([fc.string(), notText])(
    "should ignore only the fields that have an incorrect type",
    (command, wrong) => {
      const raw = JSON.stringify({
        command: wrong,
        cwd: wrong,
        duration_ms: "1",
        file_path: wrong,
        tool_input: { command, file_path: wrong },
        tool_name: wrong,
      });

      expect(readHookPayload(raw)).toStrictEqual({
        ...EMPTY,
        tool_input: { command, file_path: undefined },
      });
    }
  );

  it.each(["", "not json", "[]", "null", '"text"', '{"tool_input":[]}'])(
    "should read no field from %j",
    (raw) => {
      const result = readHookPayload(raw);

      expect(result).toStrictEqual(EMPTY);
    }
  );
});
