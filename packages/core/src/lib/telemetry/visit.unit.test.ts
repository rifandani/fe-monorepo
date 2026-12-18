import { describe, expect, it } from "@effect/vitest";
import { ioPropertyOptions } from "@test/arbitraries";
import { recordingTelemetry } from "@test/telemetry";
import { endSession, Session } from "@workspace/core/session/session";
import { Duration, Effect, Layer, Schema } from "effect";
import { TestClock } from "effect/testing";

import { enrichTelemetry } from "./enrichment.ts";
import { makeVisit, visitAttributes, visitStorageKey } from "./visit.ts";
import type { VisitLock, VisitStorage } from "./visit.ts";

const idleLimit = Duration.minutes(30);
const idleLimitMillis = Duration.toMillis(idleLimit);

const memoryStorage = (): VisitStorage & { values: Map<string, string> } => {
  const values = new Map<string, string>();

  return {
    get: (key) => values.get(key),
    set: (key, value) => {
      values.set(key, value);
    },
    values,
  };
};

const releaseNothing = (): void => undefined;

const memoryLocks = () => {
  const held = new Set<string>();

  const page = () => {
    const mine = new Set<string>();

    const lock: VisitLock = {
      hold: (id, onRefused) => {
        if (held.has(id)) {
          onRefused();

          return releaseNothing;
        }

        held.add(id);
        mine.add(id);

        return () => {
          held.delete(id);
          mine.delete(id);
        };
      },
    };

    const unload = () => {
      for (const id of mine) {
        held.delete(id);
      }

      mine.clear();
    };

    return { lock, unload };
  };

  return { held, page };
};

const duplicateOf = (storage: ReturnType<typeof memoryStorage>) => {
  const copy = memoryStorage();

  for (const [key, value] of storage.values) {
    copy.set(key, value);
  }

  return copy;
};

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
      const visit = yield* makeVisit({ storage: memoryStorage() });

      expect(visit.id()).toMatch(/^[0-9a-f]{32}$/u);
    })
  );

  it.effect("should give each new Visit its own id", () =>
    Effect.gen(function* () {
      const first = yield* makeVisit({ storage: memoryStorage() });
      const second = yield* makeVisit({ storage: memoryStorage() });

      expect(first.id()).not.toBe(second.id());
    })
  );

  it.effect("should keep the Visit at a reload within 30 min of input", () =>
    Effect.gen(function* () {
      const storage = memoryStorage();
      const before = yield* makeVisit({ storage });
      const id = before.id();

      yield* wait(idleLimitMillis - 1);
      const after = yield* makeVisit({ storage });

      expect(after.id()).toBe(id);
    })
  );

  it.effect(
    "should start a new Visit at a reload after 30 min with no input",
    () =>
      Effect.gen(function* () {
        const storage = memoryStorage();
        const before = yield* makeVisit({ storage });
        const id = before.id();

        yield* wait(idleLimitMillis);
        const after = yield* makeVisit({ storage });

        expect(after.id()).not.toBe(id);
      })
  );

  it.effect(
    "should start a new Visit when the stored value is not a Visit",
    () =>
      Effect.gen(function* () {
        const storage = memoryStorage();
        storage.set(visitStorageKey, "not json");

        const visit = yield* makeVisit({ storage });

        expect(visit.id()).toMatch(/^[0-9a-f]{32}$/u);
      })
  );

  it.effect("should keep working when the storage fails", () =>
    Effect.gen(function* () {
      const failing: VisitStorage = {
        get: () => {
          throw new Error("blocked");
        },
        set: () => {
          throw new Error("full");
        },
      };

      const visit = yield* makeVisit({ storage: failing });
      visit.input();
      visit.renew();

      expect(visit.id()).toMatch(/^[0-9a-f]{32}$/u);
    })
  );

  it.effect(
    "should start a new Visit at the next read after 30 min with no input",
    () =>
      Effect.gen(function* () {
        const visit = yield* makeVisit({ storage: memoryStorage() });
        const id = visit.id();

        yield* wait(idleLimitMillis);

        expect(visit.id()).not.toBe(id);
      })
  );

  it.effect(
    "should keep the Visit when input comes within 30 min of the last input",
    () =>
      Effect.gen(function* () {
        const visit = yield* makeVisit({ storage: memoryStorage() });
        const id = visit.id();

        yield* wait(idleLimitMillis - 1);
        visit.input();
        yield* wait(idleLimitMillis - 1);

        expect(visit.id()).toBe(id);
      })
  );

  it.effect("should start a new Visit at End Session", () =>
    Effect.gen(function* () {
      const visit = yield* makeVisit({ storage: memoryStorage() });
      const id = visit.id();

      visit.renew();

      expect(visit.id()).not.toBe(id);
    })
  );

  it.effect(
    "should keep the Visit for any time while the app is in the foreground",
    () =>
      Effect.gen(function* () {
        const visit = yield* makeVisit({ storage: memoryStorage() });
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
        const visit = yield* makeVisit({ storage: memoryStorage() });
        visit.foreground();
        const id = visit.id();

        visit.background();
        yield* wait(idleLimitMillis);
        visit.foreground();

        expect(visit.id()).not.toBe(id);
      })
  );

  it.effect.prop(
    "should start one new Visit for each gap of 30 min or more between inputs",
    [upTo(Schema.Tuple([gapSchema, Schema.Boolean]), 20)],
    ([steps]) =>
      Effect.gen(function* () {
        const visit = yield* makeVisit({ storage: memoryStorage() });
        const ids = new Set([visit.id()]);

        for (const [gap, readBeforeInput] of steps) {
          yield* wait(gap);

          if (readBeforeInput) {
            ids.add(visit.id());
          }

          visit.input();
          ids.add(visit.id());
        }

        const idleGaps = steps.filter(([gap]) => gap >= idleLimitMillis);
        expect(ids.size).toBe(1 + idleGaps.length);
      }),
    ioPropertyOptions()
  );

  it.effect.prop(
    "should start one new Visit for each stay of 30 min or more in the background",
    [upTo(Schema.Tuple([idleGapSchema, gapSchema]), 20)],
    ([stays]) =>
      Effect.gen(function* () {
        const visit = yield* makeVisit({ storage: memoryStorage() });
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
    "should keep the Visit at a reload if and only if it comes within 30 min of input",
    [gapSchema],
    ([gap]) =>
      Effect.gen(function* () {
        const storage = memoryStorage();
        const before = yield* makeVisit({ storage });
        const id = before.id();

        yield* wait(gap);
        const after = yield* makeVisit({ storage });

        expect(after.id() === id).toBe(gap < idleLimitMillis);
      }),
    ioPropertyOptions()
  );

  it.effect.prop(
    "should never reuse an id after End Session",
    [upTo(Schema.Literals(["input", "renew", "background", "foreground"]), 30)],
    ([events]) =>
      Effect.gen(function* () {
        const visit = yield* makeVisit({ storage: memoryStorage() });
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

  it.effect.prop(
    "should never give two tabs the same Visit",
    [upTo(gapSchema, 10)],
    ([gaps]) =>
      Effect.gen(function* () {
        const tabA = yield* makeVisit({ storage: memoryStorage() });
        const tabB = yield* makeVisit({ storage: memoryStorage() });

        for (const gap of gaps) {
          yield* wait(gap);
          expect(tabA.id()).not.toBe(tabB.id());
        }
      }),
    ioPropertyOptions()
  );

  it.effect(
    "should give a duplicated tab its own Visit while the first tab is open",
    () =>
      Effect.gen(function* () {
        const locks = memoryLocks();
        const storage = memoryStorage();
        const first = yield* makeVisit({ storage, lock: locks.page().lock });

        const duplicate = yield* makeVisit({
          storage: duplicateOf(storage),
          lock: locks.page().lock,
        });

        expect(duplicate.id()).not.toBe(first.id());
      })
  );

  it.effect(
    "should keep the Visit at a reload, after the old page unloads",
    () =>
      Effect.gen(function* () {
        const locks = memoryLocks();
        const storage = memoryStorage();
        const before = locks.page();
        const id = (yield* makeVisit({ storage, lock: before.lock })).id();

        before.unload();
        const after = yield* makeVisit({ storage, lock: locks.page().lock });

        expect(after.id()).toBe(id);
      })
  );

  it.effect(
    "should give a duplicated tab its own Visit after the first tab renews its Visit",
    () =>
      Effect.gen(function* () {
        const locks = memoryLocks();
        const storage = memoryStorage();
        const first = yield* makeVisit({ storage, lock: locks.page().lock });

        first.renew();
        yield* wait(idleLimitMillis);
        const renewedId = first.id();

        const duplicate = yield* makeVisit({
          storage: duplicateOf(storage),
          lock: locks.page().lock,
        });

        expect(duplicate.id()).not.toBe(renewedId);
      })
  );

  it.effect("should hold only the lock of the current Visit", () =>
    Effect.gen(function* () {
      const locks = memoryLocks();

      const visit = yield* makeVisit({
        storage: memoryStorage(),
        lock: locks.page().lock,
      });

      visit.renew();
      yield* wait(idleLimitMillis);
      const id = visit.id();

      expect([...locks.held]).toEqual([id]);
    })
  );

  it.effect(
    "should start a new Visit when the lock of the stored Visit is refused later",
    () =>
      Effect.gen(function* () {
        let refuse = releaseNothing;

        const lateLock: VisitLock = {
          hold: (_id, onRefused) => {
            refuse = onRefused;

            return releaseNothing;
          },
        };

        const visit = yield* makeVisit({
          storage: memoryStorage(),
          lock: lateLock,
        });

        const id = visit.id();

        refuse();

        expect(visit.id()).not.toBe(id);
      })
  );

  it.effect(
    "should start a new Visit at each app open when the app keeps no Visit",
    () =>
      Effect.gen(function* () {
        const first = yield* makeVisit();

        yield* wait(1);
        const second = yield* makeVisit();

        expect(second.id()).not.toBe(first.id());
      })
  );

  it.effect.prop(
    "should never give a tab and its duplicate the same Visit while both are open",
    [
      upTo(
        Schema.Tuple([
          Schema.Literals(["first", "duplicate"]),
          Schema.Literals(["input", "renew", "background", "foreground"]),
          gapSchema,
        ]),
        20
      ),
    ],
    ([steps]) =>
      Effect.gen(function* () {
        const locks = memoryLocks();
        const storage = memoryStorage();

        const tabs = {
          first: yield* makeVisit({ storage, lock: locks.page().lock }),
          duplicate: yield* makeVisit({
            storage: duplicateOf(storage),
            lock: locks.page().lock,
          }),
        };

        for (const [tab, event, gap] of steps) {
          yield* wait(gap);
          tabs[tab][event]();
          expect(tabs.first.id()).not.toBe(tabs.duplicate.id());
        }
      }),
    ioPropertyOptions()
  );
});

describe("visitAttributes", () => {
  it.effect("should put the Visit id on each span and log as session.id", () =>
    Effect.gen(function* () {
      const visit = yield* makeVisit({ storage: memoryStorage() });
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
        const visit = yield* makeVisit({ storage: memoryStorage() });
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
        const visit = yield* makeVisit({ storage: memoryStorage() });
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
