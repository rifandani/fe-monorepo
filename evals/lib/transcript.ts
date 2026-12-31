import { readFileSync } from "node:fs";

import { Option, Predicate, Schema } from "effect";

const ToolInput = Schema.Struct({
  command: Schema.optional(Schema.String),
  file_path: Schema.optional(Schema.String),
  pattern: Schema.optional(Schema.String),
  skill: Schema.optional(Schema.String),
});

const TextPart = Schema.Struct({ text: Schema.optional(Schema.String) });

const ContentBlockSchema = Schema.Struct({
  content: Schema.optional(
    Schema.Union([Schema.String, Schema.Array(TextPart)])
  ),
  id: Schema.optional(Schema.String),
  input: Schema.optional(ToolInput),
  is_error: Schema.optional(Schema.Boolean),
  name: Schema.optional(Schema.String),
  tool_use_id: Schema.optional(Schema.String),
  type: Schema.String,
});

const StreamEventSchema = Schema.Struct({
  is_error: Schema.optional(Schema.Boolean),
  message: Schema.optional(
    Schema.Struct({
      content: Schema.Union([Schema.String, Schema.Array(ContentBlockSchema)]),
    })
  ),
  num_turns: Schema.optional(Schema.Finite),
  rate_limit_info: Schema.optional(
    Schema.Struct({
      unifiedWindows: Schema.optional(
        Schema.Struct({
          five_hour: Schema.optional(
            Schema.Struct({ utilization: Schema.optional(Schema.Finite) })
          ),
        })
      ),
    })
  ),
  result: Schema.optional(Schema.String),
  total_cost_usd: Schema.optional(Schema.Finite),
  type: Schema.String,
});

type ContentBlock = typeof ContentBlockSchema.Type;

const decodeEvent = Schema.decodeUnknownOption(
  Schema.fromJsonString(StreamEventSchema)
);

export interface ToolCall {
  readonly name: string;
  readonly input: typeof ToolInput.Type;
  readonly output: string;
  readonly isError: boolean;
}

export interface Transcript {
  readonly answer: string;
  readonly calls: readonly ToolCall[];
  readonly commands: readonly ToolCall[];
  readonly costUsd: number;
  readonly turns: number;
  readonly usage: number;
  readonly isComplete: boolean;
}

const textOf = (content: ContentBlock["content"] = "") =>
  Predicate.isString(content)
    ? content
    : content.map(({ text = "" }) => text).join("\n");

const blocksOf = (
  events: readonly (typeof StreamEventSchema.Type)[],
  type: string
): readonly ContentBlock[] =>
  events.flatMap(({ message: { content } = { content: "" } }) =>
    Predicate.isString(content)
      ? []
      : content.filter((block) => block.type === type)
  );

export const readTranscript = (file: string): Transcript => {
  const events = readFileSync(file, "utf-8")
    .split("\n")
    .flatMap((line) => Option.toArray(decodeEvent(line)));

  const results = new Map(
    blocksOf(events, "tool_result").map((block) => [block.tool_use_id, block])
  );

  const calls = blocksOf(events, "tool_use").map(
    ({ id, input = {}, name = "" }): ToolCall => ({
      input,
      isError: results.get(id)?.is_error === true,
      name,
      output: textOf(results.get(id)?.content),
    })
  );

  const end = events.findLast(({ type }) => type === "result");

  const usages = events.map(
    ({ rate_limit_info: info }) =>
      info?.unifiedWindows?.five_hour?.utilization ?? 0
  );

  return {
    answer: end?.result ?? "",
    calls,
    commands: calls.filter(({ name }) => name === "Bash"),
    costUsd: end?.total_cost_usd ?? 0,
    isComplete: end !== undefined && end.is_error !== true,
    turns: end?.num_turns ?? 0,
    usage: Math.max(0, ...usages),
  };
};
