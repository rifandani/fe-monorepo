import path from "node:path";

import { Option, Schema } from "effect";

const Payload = Schema.Struct({
  cwd: Schema.optional(Schema.String),
  file_path: Schema.optional(Schema.String),
  tool_input: Schema.optional(
    Schema.Struct({
      command: Schema.optional(Schema.String),
      file_path: Schema.optional(Schema.String),
    })
  ),
});

const decodePayload = Schema.decodeUnknownOption(
  Schema.fromJsonString(Payload)
);

const patchedFilePattern =
  /^\*\*\* (?:(?:Add|Update) File|Move to): (?<file>.+?)\r?$/gmu;

const patchedFiles = (patch: string) =>
  [...patch.matchAll(patchedFilePattern)].map(
    (match) => match.groups?.file ?? ""
  );

const isInside = (root: string, file: string) =>
  file.startsWith(`${path.resolve(root)}${path.sep}`);

export const editedFiles = (raw: string, root: string): string[] => {
  const payload = Option.getOrUndefined(decodePayload(raw));
  const toolInput = payload?.tool_input;
  const file = toolInput?.file_path ?? payload?.file_path;

  const files =
    file === undefined ? patchedFiles(toolInput?.command ?? "") : [file];

  const resolved = files
    .map((edited) => path.resolve(payload?.cwd ?? root, edited))
    .filter((edited) => isInside(root, edited));

  return [...new Set(resolved)];
};
