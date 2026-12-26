import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import { editedFiles as editedFilesIn } from "./edited-files.ts";
import type { WorkingTree } from "./edited-files.ts";

const ROOT = "/repo";

const NOW = 100_000;

const treeOf = (changes: Record<string, number>): WorkingTree => ({
  now: NOW,
  dirtyFiles: () => Object.keys(changes),
  changedAt: (file) => changes[file.slice(`${ROOT}/`.length)],
});

const editedFiles = (raw: string, root: string) =>
  editedFilesIn(raw, root, treeOf({ "dirty.ts": NOW }));

const bashCall = (fields: { readonly duration_ms?: number }) =>
  JSON.stringify({
    tool_name: "Bash",
    tool_input: { command: "sed -i '' s/a/b/ new.ts" },
    ...fields,
  });

const codexPatch = (...lines: string[]) =>
  JSON.stringify({
    cwd: ROOT,
    tool_name: "apply_patch",
    tool_input: {
      command: ["*** Begin Patch", ...lines, "*** End Patch"].join("\n"),
    },
  });

describe("editedFiles", () => {
  it("should read the file of a Claude Code edit", () => {
    const payload = JSON.stringify({
      tool_name: "Edit",
      tool_input: { file_path: "/repo/apps/spa/src/app/main.tsx" },
    });

    const files = editedFiles(payload, ROOT);

    expect(files).toStrictEqual(["/repo/apps/spa/src/app/main.tsx"]);
  });

  it("should read the file of a Cursor afterFileEdit event", () => {
    const payload = JSON.stringify({
      hook_event_name: "afterFileEdit",
      file_path: "/repo/README.md",
    });

    const files = editedFiles(payload, ROOT);

    expect(files).toStrictEqual(["/repo/README.md"]);
  });

  it("should read each added, updated and moved file of a Codex patch", () => {
    const payload = codexPatch(
      "*** Add File: scripts/new.ts",
      "+export const a = 1;",
      "*** Update File: scripts/old.ts",
      "*** Move to: scripts/moved.ts",
      "@@",
      "-const b = 1;",
      "+const b = 2;",
      "*** Delete File: scripts/gone.ts"
    );

    const files = editedFiles(payload, ROOT);

    expect(files).toStrictEqual([
      "/repo/scripts/new.ts",
      "/repo/scripts/old.ts",
      "/repo/scripts/moved.ts",
    ]);
  });

  it("should ignore a patch marker inside the added text", () => {
    const payload = codexPatch(
      "*** Add File: docs/patch.md",
      "+*** Add File: not-a-file.ts"
    );

    const files = editedFiles(payload, ROOT);

    expect(files).toStrictEqual(["/repo/docs/patch.md"]);
  });

  it("should resolve a relative path from the folder of the session", () => {
    const payload = JSON.stringify({
      cwd: "/repo/apps/spa",
      tool_input: { file_path: "src/app/main.tsx" },
    });

    const files = editedFiles(payload, ROOT);

    expect(files).toStrictEqual(["/repo/apps/spa/src/app/main.tsx"]);
  });

  it("should give a file that is edited two times in one patch only once", () => {
    const payload = codexPatch(
      "*** Update File: a.ts",
      "*** Update File: a.ts"
    );

    const files = editedFiles(payload, ROOT);

    expect(files).toStrictEqual(["/repo/a.ts"]);
  });

  it.each(["/tmp/notes.md", "/repo-other/a.ts", "/repo/../secret.ts"])(
    "should skip %s, which is outside the repo",
    (file) => {
      const payload = JSON.stringify({ tool_input: { file_path: file } });

      const files = editedFiles(payload, ROOT);

      expect(files).toStrictEqual([]);
    }
  );

  it("should give only the dirty files that changed while a Bash command ran", () => {
    const tree = treeOf({ "new.ts": NOW - 1000, "old.ts": NOW - 60_000 });

    const files = editedFilesIn(bashCall({ duration_ms: 5000 }), ROOT, tree);

    expect(files).toStrictEqual(["/repo/new.ts"]);
  });

  it("should give no file for a Bash command without a duration", () => {
    const files = editedFilesIn(bashCall({}), ROOT, treeOf({ "new.ts": NOW }));

    expect(files).toStrictEqual([]);
  });

  test.prop([fc.oneof(fc.string(), fc.json())])(
    "should never throw on an unreadable payload",
    (payload) => {
      expect(() => editedFiles(payload, ROOT)).not.toThrow();
    }
  );
});
