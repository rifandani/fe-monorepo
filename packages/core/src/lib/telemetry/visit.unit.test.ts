import { describe, expect, it } from "@effect/vitest";
import { ioPropertyOptions } from "@test/arbitraries";
import { recordingTelemetry } from "@test/telemetry";
import { endSession, Session } from "@workspace/core/session/session";
import { Duration, Effect, Layer, Schema } from "effect";
import { TestClock } from "effect/testing";

import { enrichTelemetry } from "./enrichment.ts";
import { makeVisit, visitAttributes } from "./visit.ts";

const idleLimit = Duration.minutes(30);
const idleLimitMillis = Duration.toMillis(idleLimit);

const wait = (millis: number) => TestClock.adjust(Duration.millis(millis));

const shortGapSchema = Schema.Int.check(
  Schema.isBetween({ minimum: 0, maximum: idleLimitMillis - 1 })
);

const idleGapSchema = Schema.Int.check(
  Schema.isBetween({ minimum: idleLimitMillis, maximum: idleLimitMillis * 10 })
);

const gapSchema = Schema.Union([shortGapSchema, idleGapSchema]);

const upTo = <S extends Schema.Top>(item: S, maxLength: number) =>
  Schema.Array(item).check(Schema.isMaxLength(maxLength));

describe("makeVisit", () => {
  it.effect("should start a new Visit when the app opens", () =>
    Effect.gen(function* () {
      const visit = yield* makeVisit();

      expect(visit.id()).toMatch(/^[0-9a-f]{32}$/u);
    })
  );

  it.effect("should give each new Visit its own id", () =>
    Effect.gen(function* () {
      const first = yield* makeVisit();
      const second = yield* makeVisit();

      expect(first.id()).not.toBe(second.id());
    })
  );

  it.effect("should start a new Visit at End Session", () =>
    Effect.gen(function* () {
      const visit = yield* makeVisit();
      const id = visit.id();

      visit.renew();

      expect(visit.id()).not.toBe(id);
    })
  );

  it.effect(
    "should keep the Visit for any time while the app is in the foreground",
    () =>
      Effect.gen(function* () {
        const visit = yield* makeVisit();
        visit.foreground();
        const id = visit.id();

        yield* wait(idleLimitMillis * 5);

        expect(visit.id()).toBe(id);
      })
  );

  it.effect(
    "should start a new Visit when the app comes back after 30 min in the background",
    () =>
      Effect.gen(function* () {
        const visit = yield* makeVisit();
        visit.foreground();
        const id = visit.id();

        visit.background();
        yield* wait(idleLimitMillis);
        visit.foreground();

        expect(visit.id()).not.toBe(id);
      })
  );

  it.effect.prop(
    "should start one new Visit for each stay of 30 min or more in the background",
    [upTo(Schema.Tuple([idleGapSchema, gapSchema]), 20)],
    ([stays]) =>
      Effect.gen(function* () {
        const visit = yield* makeVisit();
        visit.foreground();
        const ids = new Set([visit.id()]);

        for (const [foregroundTime, backgroundTime] of stays) {
          yield* wait(foregroundTime);
          ids.add(visit.id());
          visit.background();
          yield* wait(backgroundTime);
          visit.foreground();
          ids.add(visit.id());
        }

        const longStays = stays.filter(
          ([, backgroundTime]) => backgroundTime >= idleLimitMillis
        );

        expect(ids.size).toBe(1 + longStays.length);
      }),
    ioPropertyOptions()
  );

  it.effect.prop(
    "should never reuse an id after End Session",
    [upTo(Schema.Literals(["renew", "background", "foreground"]), 30)],
    ([events]) =>
      Effect.gen(function* () {
        const visit = yield* makeVisit();
        const seen = new Set([visit.id()]);
        const reused: string[] = [];

        for (const event of events) {
          visit[event]();

          if (event === "renew" && seen.has(visit.id())) {
            reused.push(visit.id());
          }

          seen.add(visit.id());
        }

        expect(reused).toEqual([]);
      }),
    ioPropertyOptions()
  );

  it.effect(
    "should start a new Visit at the next read after 30 min with no foreground",
    () =>
      Effect.gen(function* () {
        const visit = yield* makeVisit();
        const id = visit.id();

        yield* wait(idleLimitMillis);

        expect(visit.id()).not.toBe(id);
      })
  );
});

describe("visitAttributes", () => {
  it.effect("should put the Visit id on each span and log as session.id", () =>
    Effect.gen(function* () {
      const visit = yield* makeVisit();
      const { layer: base, logs, spans } = recordingTelemetry();

      const layer = enrichTelemetry({
        attributes: [visitAttributes(visit)],
      }).pipe(Layer.provideMerge(base));

      yield* Effect.logError("boom").pipe(
        Effect.withSpan("work"),
        Effect.provide(layer)
      );

      expect(spans[0]?.attributes.get("session.id")).toBe(visit.id());
      expect(logs[0]?.annotations["session.id"]).toBe(visit.id());
    })
  );

  it.effect(
    "should give the next span a new session.id after 30 min idle",
    () =>
      Effect.gen(function* () {
        const visit = yield* makeVisit();
        const { layer: base, spans } = recordingTelemetry();

        const layer = enrichTelemetry({
          attributes: [visitAttributes(visit)],
        }).pipe(Layer.provideMerge(base));

        yield* Effect.void.pipe(
          Effect.withSpan("before"),
          Effect.andThen(wait(idleLimitMillis)),
          Effect.andThen(Effect.void.pipe(Effect.withSpan("after"))),
          Effect.provide(layer)
        );

        const [before, after] = spans.map((span) =>
          span.attributes.get("session.id")
        );

        expect(after).not.toBe(before);
      })
  );

  it.effect(
    "should give the next span a new session.id after End Session",
    () =>
      Effect.gen(function* () {
        const visit = yield* makeVisit();
        const { layer: base, spans } = recordingTelemetry();

        const layer = enrichTelemetry({
          attributes: [visitAttributes(visit)],
        }).pipe(
          Layer.provideMerge(base),
          Layer.merge(
            Session.layerMemory(null, {
              onEnd: Effect.sync(() => {
                visit.renew();
              }),
            })
          )
        );

        yield* Effect.void.pipe(
          Effect.withSpan("before"),
          Effect.andThen(endSession),
          Effect.andThen(Effect.void.pipe(Effect.withSpan("after"))),
          Effect.provide(layer)
        );

        const ids = new Map(
          spans.map((span) => [span.name, span.attributes.get("session.id")])
        );

        expect(ids.get("after")).not.toBe(ids.get("before"));
      })
  );
});
