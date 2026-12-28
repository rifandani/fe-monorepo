import { createHash } from "node:crypto";

export interface CheckInput {
  readonly command: readonly string[];
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly files: ReadonlyMap<string, string>;
  readonly runtime: string;
}

const ENV_NAMES = [
  "FC_NUM_RUNS",
  "FC_SEED",
  "NODE_ENV",
  "SANDBOX_RUNTIME",
  "TZ",
];

const INDEX_ENTRY = /^\d+ (?<hash>[\da-f]+) \d\t(?<file>[\s\S]+)$/u;

const STATUS_PREFIX_LENGTH = "XY ".length;

const RESULT_NAME = /^(?<key>[\da-f]{64})\.(?<exitCode>\d+)\.log$/u;

const MAX_EXIT_CODE = 125;

const entriesOf = (output: string) => output.split("\0").filter(Boolean);

export const indexedFiles = (lsFiles: string) =>
  new Map(
    entriesOf(lsFiles).flatMap((entry) => {
      const { file, hash } = INDEX_ENTRY.exec(entry)?.groups ?? {};

      return file === undefined || hash === undefined
        ? []
        : [[file, hash] as const];
    })
  );

export const changedFiles = (status: string) =>
  entriesOf(status).map((entry) => entry.slice(STATUS_PREFIX_LENGTH));

export const withChanges = (
  indexed: ReadonlyMap<string, string>,
  changed: readonly string[],
  hashes: ReadonlyMap<string, string>
) => {
  const files = new Map(indexed);

  for (const file of changed) {
    const hash = hashes.get(file);

    if (hash === undefined) {
      files.delete(file);
    } else {
      files.set(file, hash);
    }
  }

  return files;
};

export const checkKey = ({ command, env, files, runtime }: CheckInput) =>
  createHash("sha256")
    .update(
      JSON.stringify([
        command,
        runtime,
        ENV_NAMES.map((name) => env[name] ?? null),
        [...files].toSorted(([a], [b]) => (a < b ? -1 : 1)),
      ])
    )
    .digest("hex");

export const resultName = (key: string, exitCode: number) =>
  `${key}.${String(exitCode)}.log`;

export const resultsOf = (names: readonly string[], key: string) =>
  names.flatMap((name) => {
    const groups = RESULT_NAME.exec(name)?.groups;

    return groups?.key === key
      ? [{ exitCode: Number(groups.exitCode), name }]
      : [];
  });

export const canSave = (exitCode: number, before: string, after?: string) =>
  exitCode <= MAX_EXIT_CODE && before === after;
