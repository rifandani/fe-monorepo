import type { TelemetryAttributeSource } from "@workspace/core/telemetry/enrichment";
import { Option, Result, Schema } from "effect";

const mapleSessionKey = "maple.session";

const storedSessionSchema = Schema.fromJsonString(
  Schema.Struct({ id: Schema.NonEmptyString })
);

const decodeStoredSession = Schema.decodeUnknownOption(storedSessionSchema);

export const mapleSessionAttributes =
  (storage: Pick<Storage, "getItem">): TelemetryAttributeSource =>
  () => {
    const stored = Result.try(() => storage.getItem(mapleSessionKey));

    return Result.match(stored, {
      onFailure: () => ({}),
      onSuccess: (value) =>
        Option.match(decodeStoredSession(value), {
          onNone: () => ({}),
          onSome: ({ id }) => ({ "session.id": id }),
        }),
    });
  };
