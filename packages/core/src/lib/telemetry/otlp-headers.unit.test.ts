import { fc, test } from "@fast-check/vitest";
import { Exit, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { otlpHeadersSchema, toHeaderRecord } from "./otlp-headers.ts";

describe("otlpHeadersSchema", () => {
  it("should accept the ingest key header of a Telemetry Backend", () => {
    const value = "Authorization=Bearer%20maple-ingest-key-0001";

    const decoded = Schema.decodeExit(otlpHeadersSchema)(value);

    expect(Exit.isSuccess(decoded)).toBe(true);
  });

  it("should accept an empty value, for a backend with no ingest key", () => {
    const value = "";

    const decoded = Schema.decodeExit(otlpHeadersSchema)(value);

    expect(Exit.isSuccess(decoded)).toBe(true);
  });

  it("should reject a bare key without a value", () => {
    const value = "Authorization";

    const decoded = Schema.decodeExit(otlpHeadersSchema)(value);

    expect(Exit.isFailure(decoded)).toBe(true);
  });
});

describe("toHeaderRecord", () => {
  it("should decode the URL-encoded value of each header", () => {
    const headers = otlpHeadersSchema.make(
      "Authorization=Bearer%20maple-ingest-key-0001,x-team=web"
    );

    const record = toHeaderRecord(headers);

    expect(record).toEqual({
      Authorization: "Bearer maple-ingest-key-0001",
      "x-team": "web",
    });
  });

  it("should give no headers for an empty value", () => {
    const headers = otlpHeadersSchema.make("");

    const record = toHeaderRecord(headers);

    expect(record).toEqual({});
  });

  it("should keep a value that is not valid URL encoding as it is", () => {
    const headers = otlpHeadersSchema.make("x-ratio=100%");

    const record = toHeaderRecord(headers);

    expect(record).toEqual({ "x-ratio": "100%" });
  });

  test.prop([fc.dictionary(headerNameArb, fc.string(), { minKeys: 1 })])(
    "should always give back the headers that were encoded",
    (headers) => {
      const encoded = otlpHeadersSchema.make(
        Object.entries(headers)
          .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
          .join(",")
      );

      const record = toHeaderRecord(encoded);

      expect(record).toEqual(headers);
    }
  );
});

const headerNameArb = fc.stringMatching(/^[A-Za-z][A-Za-z0-9-]*$/u);
