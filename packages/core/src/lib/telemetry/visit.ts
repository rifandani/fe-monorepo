import type { TelemetryAttributeSource } from "@workspace/core/telemetry/enrichment";
import { Clock, Duration, Effect, Random } from "effect";

const idleLimitMillis = Duration.toMillis(Duration.minutes(30));

interface VisitState {
  readonly id: string;
  readonly lastActiveAt: number;
  readonly active: boolean;
}

export interface Visit {
  readonly id: () => string;
  readonly foreground: () => void;
  readonly background: () => void;
  readonly renew: () => void;
}

const isIdle = (state: VisitState, now: number) =>
  !state.active && now - state.lastActiveAt >= idleLimitMillis;

const hexOf32Bits = (random: Random.Random) =>
  Math.floor(random.nextDoubleUnsafe() * 2 ** 32)
    .toString(16)
    .padStart(8, "0");

export const makeVisit = Effect.fn("visit.make")(function* () {
  const clock = yield* Clock.Clock;
  const random = yield* Random.Random;

  const now = () => clock.currentTimeMillisUnsafe();

  const newVisit = (at: number, active: boolean): VisitState => ({
    id: Array.from({ length: 4 }, () => hexOf32Bits(random)).join(""),
    lastActiveAt: at,
    active,
  });

  let state = newVisit(now(), false);

  const renewIfIdle = (at: number) => {
    if (isIdle(state, at)) {
      state = newVisit(at, false);
    }
  };

  return {
    id: () => {
      renewIfIdle(now());

      return state.id;
    },
    foreground: () => {
      const at = now();
      renewIfIdle(at);
      state = { ...state, lastActiveAt: at, active: true };
    },
    background: () => {
      state = { ...state, lastActiveAt: now(), active: false };
    },
    renew: () => {
      state = newVisit(now(), state.active);
    },
  } satisfies Visit;
});

export const visitAttributes =
  (visit: Visit): TelemetryAttributeSource =>
  () => ({ "session.id": visit.id() });
