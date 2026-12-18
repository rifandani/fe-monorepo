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

export interface VisitLock {
  readonly hold: (id: string, onRefused: () => void) => () => void;
}

const releaseNothing = (): void => undefined;

export const memoryVisitLock: VisitLock = {
  hold: () => releaseNothing,
};

export interface VisitOptions {
  readonly storage?: VisitStorage;
  readonly lock?: VisitLock;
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

const keepStateInMemoryOnly = (): void => undefined;

const writeStored = (storage: VisitStorage, state: VisitState) => {
  try {
    storage.set(visitStorageKey, Schema.encodeSync(visitStateJson)(state));
  } catch {
    keepStateInMemoryOnly();
  }
};

const hexOf32Bits = (random: Random.Random) =>
  Math.floor(random.nextDoubleUnsafe() * 2 ** 32)
    .toString(16)
    .padStart(8, "0");

export const makeVisit = Effect.fn("visit.make")(function* (
  options: VisitOptions = {}
) {
  const { lock = memoryVisitLock, storage } = options;
  const clock = yield* Clock.Clock;
  const random = yield* Random.Random;

  const now = () => clock.currentTimeMillisUnsafe();

  const newVisit = (at: number, active: boolean): VisitState => ({
    id: Array.from({ length: 4 }, () => hexOf32Bits(random)).join(""),
    lastActiveAt: at,
    active,
  });

  const stored = storage === undefined ? Option.none() : readStored(storage);

  let state: VisitState = Option.match(stored, {
    onNone: () => newVisit(now(), false),
    onSome: (previous) =>
      isIdle({ ...previous, active: false }, now())
        ? newVisit(now(), false)
        : { ...previous, lastActiveAt: now(), active: false },
  });

  let release = releaseNothing;

  const renew = () => {
    save(newVisit(now(), state.active));
  };

  const holdCurrent = () => {
    release();
    const { id } = state;

    const releaseThis = lock.hold(id, () => {
      if (state.id === id) {
        renew();
      }
    });

    if (state.id === id) {
      release = releaseThis;
    }
  };

  const save = (next: VisitState) => {
    const changed = next.id !== state.id;
    state = next;

    if (storage !== undefined) {
      writeStored(storage, next);
    }

    if (changed) {
      holdCurrent();
    }
  };

  save(state);
  holdCurrent();

  const renewIfIdle = (at: number) => {
    if (isIdle(state, at)) {
      save(newVisit(at, false));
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
    renew,
  } satisfies Visit;
});

export const visitAttributes =
  (visit: Visit): TelemetryAttributeSource =>
  () => ({ "session.id": visit.id() });
