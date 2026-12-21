import type { TelemetryAttributeSource } from "@workspace/core/telemetry/enrichment";
import { Option, Result, Schema } from "effect";

const mapleSessionKey = "maple.session";

const mapleSessionIdSchema = Schema.NonEmptyString.pipe(
  Schema.brand("MapleSessionId")
);

const storedSessionSchema = Schema.fromJsonString(
  Schema.Struct({ id: mapleSessionIdSchema })
);

const decodeStoredSession = Schema.decodeUnknownOption(storedSessionSchema);

export const mapleSessionAttributes =
  (storage: () => Pick<Storage, "getItem">): TelemetryAttributeSource =>
  () => {
    const stored = Result.try(() => storage().getItem(mapleSessionKey));

    return Result.match(stored, {
      onFailure: () => ({}),
      onSuccess: (value) =>
        Option.match(decodeStoredSession(value), {
          onNone: () => ({}),
          onSome: ({ id }) => ({ "session.id": id }),
        }),
    });
  };

const storedRecordSchema = Schema.fromJsonString(
  Schema.Record(Schema.String, Schema.Unknown)
);

const decodeStoredRecord = Schema.decodeUnknownOption(storedRecordSchema);

export interface MapleSessionRenewal {
  readonly storage: () => Pick<Storage, "getItem" | "setItem">;
  readonly signalInput: () => void;
}

export const renewMapleSession = ({
  storage,
  signalInput,
}: MapleSessionRenewal): void => {
  const expired = Result.try(() =>
    Option.map(
      decodeStoredRecord(storage().getItem(mapleSessionKey)),
      (record) => {
        storage().setItem(
          mapleSessionKey,
          JSON.stringify({ ...record, lastActivityAt: 0 })
        );
      }
    )
  );

  if (Result.isSuccess(expired) && Option.isSome(expired.success)) {
    signalInput();
  }
};
