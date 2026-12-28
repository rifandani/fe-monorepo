import { fc, test } from "@fast-check/vitest";
import { Option, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { readHookPayload } from "./hook-payload.ts";

const optionalString = Schema.optional(Schema.String);

const decodeReference = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Struct({
      command: optionalString,
      cwd: optionalString,
      duration_ms: Schema.optional(Schema.Finite),
      file_path: optionalString,
      tool_input: Schema.optional(
        Schema.Struct({ command: optionalString, file_path: optionalString })
      ),
      tool_name: optionalString,
    })
  )
);

const field = fc.oneof(
  { weight: 4, arbitrary: fc.string() },
  { weight: 1, arbitrary: fc.jsonValue() }
);

const payload = fc.record(
  {
    command: field,
    cwd: field,
    duration_ms: fc.oneof(fc.nat(), fc.jsonValue()),
    file_path: field,
    tool_input: fc.oneof(
      fc.record({ command: field, file_path: field }, { requiredKeys: [] }),
      fc.jsonValue()
    ),
    tool_name: field,
  },
  { requiredKeys: [] }
);

describe("readHookPayload", () => {
  test.prop([fc.oneof(payload, fc.jsonValue())])(
    "should accept the same payloads as an Effect Schema",
    (value) => {
      const raw = JSON.stringify(value);

      expect(readHookPayload(raw) !== undefined).toBe(
        Option.isSome(decodeReference(raw))
      );
    }
  );

  it.each(["", "not json", "[]", "null", '{"command":1}'])(
    "should not read %j",
    (raw) => {
      const result = readHookPayload(raw);

      expect(result).toBeUndefined();
    }
  );
});
