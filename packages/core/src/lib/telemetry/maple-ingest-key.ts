import { Schema } from "effect";

export const mapleIngestKeySchema = Schema.String.check(
  Schema.isPattern(/^maple_pk_[\w-]+$/u, {
    expected: "a public Maple ingest key (maple_pk_…)",
  })
).pipe(Schema.brand("MapleIngestKey"));

export type MapleIngestKey = typeof mapleIngestKeySchema.Type;
