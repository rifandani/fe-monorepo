import { describe, expect, it } from "@effect/vitest";
import { fc, test } from "@fast-check/vitest";
import { ioPropertyOptions } from "@test/arbitraries";
import { server } from "@test/msw";
import { cdnApi, toCdnFile } from "@workspace/core/cdn/api";
import { Arbitrary, Effect, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, vi } from "vitest";

const fileUrl = "https://cdn.example.com/a.png";

const bytesArbitrary = Arbitrary.schema(
  Schema.Array(Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 255 })))
).pipe(Arbitrary.map((values) => Uint8Array.from(values)));

const getCdnFile = (url: string) =>
  cdnApi.getCdnFile({ url }).pipe(Effect.provide(FetchHttpClient.layer));

const serveBody = (body: BodyInit | null, init?: ResponseInit) => {
  server.use(http.get(fileUrl, () => new HttpResponse(body, init)));
};

describe("cdnApi.getCdnFile", () => {
  it.effect("should return the blob, the headers and the response", () =>
    Effect.gen(function* () {
      serveBody("img", { headers: { "content-type": "image/png" } });

      const result = yield* getCdnFile(fileUrl);

      const text = yield* Effect.promise(async () => await result.blob.text());
      expect(text).toBe("img");
      expect(result.blob.type).toBe("image/png");
      expect(result.headers["content-type"]).toBe("image/png");
      expect(result.response.status).toBe(200);
    })
  );

  it.effect("should leave the blob type empty when the CDN names none", () =>
    Effect.gen(function* () {
      serveBody(new Uint8Array([1, 2, 3]));

      const result = yield* getCdnFile(fileUrl);

      expect(result.headers["content-type"]).toBeUndefined();
      expect(result.blob.type).toBe("");
      expect(result.blob.size).toBe(3);
    })
  );

  it.effect("should fail on a 500", () =>
    Effect.gen(function* () {
      serveBody(null, { status: 500 });

      const error = yield* Effect.flip(getCdnFile(fileUrl));

      expect(error._tag).toBe("HttpClientError");
      expect(error.response?.status).toBe(500);
    })
  );

  it.effect.prop(
    "should always keep every byte of the body",
    [bytesArbitrary],
    ([bytes]) =>
      Effect.gen(function* () {
        serveBody(bytes);

        const result = yield* getCdnFile(fileUrl);

        const body = yield* Effect.promise(
          async () => await result.blob.arrayBuffer()
        );

        expect(new Uint8Array(body)).toEqual(bytes);
      }),
    ioPropertyOptions()
  );
});

describe("toCdnFile", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should return null while the blob is undefined", () => {
    const withoutName = toCdnFile();
    const withName = toCdnFile(undefined, "a.png");

    expect(withoutName).toBeNull();
    expect(withName).toBeNull();
  });

  it("should wrap the blob in a named File that keeps its mime type", () => {
    const blob = new Blob(["img"], { type: "image/png" });

    const file = toCdnFile(blob, "a.png");

    expect(file).toBeInstanceOf(File);
    expect(file?.name).toBe("a.png");
    expect(file?.type).toBe("image/png");
  });

  it("should fall back to a placeholder name", () => {
    const blob = new Blob(["img"]);

    const file = toCdnFile(blob);

    expect(file?.name).toBe("unknown-filename");
  });

  test("should stamp the file with the current time", ({ g }) => {
    const now = g(fc.date, { noInvalidDate: true, min: new Date(0) });
    vi.setSystemTime(now);

    const file = toCdnFile(new Blob(["img"]), "a.png");

    expect(file?.lastModified).toBe(now.getTime());
  });

  test.prop([fc.uint8Array(), fc.string({ minLength: 1 })])(
    "should always keep the size and the name",
    (bytes, filename) => {
      const blob = new Blob([bytes]);

      const file = toCdnFile(blob, filename);

      expect(file?.size).toBe(bytes.length);
      expect(file?.name).toBe(filename);
    }
  );
});
