import type { TelemetryAttributeSource } from "@workspace/core/telemetry/enrichment";
import { Clock, Duration, Effect, Option, Random, Schema } from "effect";

export const visitStorageKey = "app-visit.v1";

const idleLimitMillis = Duration.toMillis(Duration.minutes(30));

const visitStateSchema = Schema.Struct({
  id: Schema.String,
  lastActiveAt: Schema.Finite,
  active: Schema.Boolean,
});

type VisitState = typeof visitStateSchema.Type;

const visitStateJson = Schema.fromJsonString(visitStateSchema);

export interface VisitStorage {
  readonly get: (key: string) => string | undefined;
  readonly set: (key: string, value: string) => void;
}

export interface Visit {
  readonly id: () => string;
  readonly input: () => void;
  readonly foreground: () => void;
  readonly background: () => void;
  readonly renew: () => void;
}

const isIdle = (state: VisitState, now: number) =>
  !state.active && now - state.lastActiveAt >= idleLimitMillis;

const readStored = (storage: VisitStorage): Option.Option<VisitState> => {
  try {
    return Option.flatMap(
      Option.fromUndefinedOr(storage.get(visitStorageKey)),
      Schema.decodeUnknownOption(visitStateJson)
    );
  } catch {
    return Option.none();
  }
};

const ignoreFailure = (): void => undefined;

const writeStored = (storage: VisitStorage, state: VisitState) => {
  try {
    storage.set(visitStorageKey, Schema.encodeSync(visitStateJson)(state));
  } catch {
    ignoreFailure();
  }
};

const hexOf32Bits = (random: Random.Random) =>
  Math.floor(random.nextDoubleUnsafe() * 2 ** 32)
    .toString(16)
    .padStart(8, "0");

export const makeVisit = Effect.fn("visit.make")(function* (
  storage: VisitStorage
) {
  const clock = yield* Clock.Clock;
  const random = yield* Random.Random;

  const now = () => clock.currentTimeMillisUnsafe();

  const newId = () =>
    Array.from({ length: 4 }, () => hexOf32Bits(random)).join("");

  let state: VisitState = Option.match(readStored(storage), {
    onNone: () => ({ id: newId(), lastActiveAt: now(), active: false }),
    onSome: (stored) =>
      isIdle({ ...stored, active: false }, now())
        ? { id: newId(), lastActiveAt: now(), active: false }
        : { ...stored, lastActiveAt: now(), active: false },
  });

  const save = (next: VisitState) => {
    state = next;
    writeStored(storage, next);
  };

  save(state);

  const renewIfIdle = (at: number) => {
    if (isIdle(state, at)) {
      save({ ...state, id: newId(), lastActiveAt: at });
    }
  };

  return {
    id: () => {
      renewIfIdle(now());

      return state.id;
    },
    input: () => {
      const at = now();
      renewIfIdle(at);
      save({ ...state, lastActiveAt: at });
    },
    foreground: () => {
      const at = now();
      renewIfIdle(at);
      save({ ...state, lastActiveAt: at, active: true });
    },
    background: () => {
      save({ ...state, lastActiveAt: now(), active: false });
    },
    renew: () => {
      save({ ...state, id: newId(), lastActiveAt: now() });
    },
  } satisfies Visit;
});

export const visitAttributes =
  (visit: Visit): TelemetryAttributeSource =>
  () => ({ "session.id": visit.id() });
