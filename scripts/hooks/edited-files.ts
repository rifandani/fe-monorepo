import path from "node:path";

import { Option, Schema } from "effect";

const Payload = Schema.Struct({
  cwd: Schema.optional(Schema.String),
  duration_ms: Schema.optional(Schema.Finite),
  file_path: Schema.optional(Schema.String),
  tool_input: Schema.optional(
    Schema.Struct({
      command: Schema.optional(Schema.String),
      file_path: Schema.optional(Schema.String),
    })
  ),
  tool_name: Schema.optional(Schema.String),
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

export interface WorkingTree {
  readonly now: number;
  readonly dirtyFiles: () => readonly string[];
  readonly changedAt: (file: string) => number | undefined;
}

const CLOCK_SLACK_MS = 1000;

const filesOfCommand = (duration: number, root: string, tree: WorkingTree) => {
  const start = tree.now - duration - CLOCK_SLACK_MS;

  return tree
    .dirtyFiles()
    .map((file) => path.resolve(root, file))
    .filter((file) => (tree.changedAt(file) ?? 0) >= start);
};

export const editedFiles = (
  raw: string,
  root: string,
  tree: WorkingTree
): string[] => {
  const payload = Option.getOrUndefined(decodePayload(raw));
  const toolInput = payload?.tool_input;

  if (payload?.tool_name === "Bash") {
    return payload.duration_ms === undefined
      ? []
      : filesOfCommand(payload.duration_ms, root, tree);
  }

  const file = toolInput?.file_path ?? payload?.file_path;

  const files =
    file === undefined ? patchedFiles(toolInput?.command ?? "") : [file];

  const resolved = files
    .map((edited) => path.resolve(payload?.cwd ?? root, edited))
    .filter((edited) => isInside(root, edited));

  return [...new Set(resolved)];
};
