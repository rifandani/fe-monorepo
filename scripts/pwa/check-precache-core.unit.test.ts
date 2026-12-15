import { describe, expect, it } from "vitest";

import { checkPrecache } from "./check-precache-core.ts";

const workerWith = (...entries: string[]): string =>
  `A([${entries.join(",")}]),H(),F(new K(U(\`index.html\`)))`;

describe("checkPrecache", () => {
  it("should accept a worker that lists each file one time", () => {
    const worker = workerWith(
      '{"revision":"aaa","url":"index.html"}',
      '{"revision":null,"url":"assets/main-1a2b.js"}'
    );

    expect(checkPrecache(worker)).toEqual({
      ok: true,
      message: "check:precache: 2 files, 0 duplicates",
    });
  });

  it("should name each file that the worker lists more than one time", () => {
    const worker = workerWith(
      '{"revision":"aaa","url":"pwa-64x64.png"}',
      '{"revision":"bbb","url":"index.html"}',
      '{"revision":"ccc","url":"pwa-64x64.png"}'
    );

    expect(checkPrecache(worker)).toEqual({
      ok: false,
      message:
        "check:precache: the service worker lists these files more than one time, and Workbox stops at startup if their revisions differ:\n  pwa-64x64.png (aaa, ccc)",
    });
  });

  it("should reject a worker with no precache list", () => {
    expect(checkPrecache("self.addEventListener(`push`,()=>{})")).toEqual({
      ok: false,
      message: "check:precache: found no precache list in the service worker",
    });
  });
});
