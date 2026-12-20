import { Exit, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { mapleIngestKeySchema } from "./maple-ingest-key.ts";

const decodes = (value: string) =>
  Exit.isSuccess(Schema.decodeExit(mapleIngestKeySchema)(value));

describe("mapleIngestKeySchema", () => {
  it("should accept a public ingest key", () => {
    expect(decodes("maple_pk_0123abcDEF")).toBe(true);
  });

  it.each([
    "maple_sk_0123abcDEF",
    "maple_pk_",
    "Bearer maple_pk_0123abcDEF",
    "maple-local-access-token",
  ])("should reject %j, which is not a public ingest key", (value) => {
    expect(decodes(value)).toBe(false);
  });
});
