import { afterEach, describe, expect, it } from "@effect/vitest";
import { Deferred, Effect } from "effect";
import { vi } from "vitest";

import { makeWebVisitLock } from "./visit-lock.ts";

const heldNames = Effect.promise(
  async () => await navigator.locks.query()
).pipe(Effect.map((snapshot) => snapshot.held?.map((lock) => lock.name) ?? []));

const refusal = (lock: ReturnType<typeof makeWebVisitLock>, id: string) =>
  Effect.gen(function* () {
    const refused = yield* Deferred.make<boolean>();

    const release = lock.hold(id, () => {
      Deferred.doneUnsafe(refused, Effect.succeed(true));
    });

    return { refused, release };
  });

describe("makeWebVisitLock", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.effect("should hold the Web Lock of the Visit until it is released", () =>
    Effect.gen(function* () {
      const release = makeWebVisitLock("visit-lock-test-held").hold(
        "a",
        () => {}
      );

      yield* Effect.yieldNow;
      const whileHeld = yield* heldNames;
      release();
      yield* Effect.promise(
        async () =>
          await navigator.locks.request("visit-lock-test-held:a", () => true)
      );
      const afterRelease = yield* heldNames;

      expect({ afterRelease, whileHeld }).toEqual({
        afterRelease: [],
        whileHeld: ["visit-lock-test-held:a"],
      });
    })
  );

  it.effect("should refuse a Visit that another tab holds", () =>
    Effect.gen(function* () {
      const first = makeWebVisitLock("visit-lock-test-tabs").hold(
        "a",
        () => {}
      );

      const second = yield* refusal(
        makeWebVisitLock("visit-lock-test-tabs"),
        "a"
      );

      const refused = yield* Deferred.await(second.refused);
      first();

      expect(refused).toBe(true);
    })
  );

  it.effect(
    "should give a Visit to a new tab after the old tab releases it",
    () =>
      Effect.gen(function* () {
        const releaseOld = makeWebVisitLock("visit-lock-test-reload").hold(
          "a",
          () => {}
        );

        releaseOld();
        yield* Effect.promise(
          async () =>
            await navigator.locks.request(
              "visit-lock-test-reload:a",
              () => true
            )
        );

        const fresh = yield* refusal(
          makeWebVisitLock("visit-lock-test-reload"),
          "a"
        );

        const held = yield* Effect.promise(
          async () =>
            await navigator.locks.request(
              "visit-lock-test-reload:a",
              { ifAvailable: true },
              (lock) => lock === null
            )
        );

        fresh.release();

        expect(held).toBe(true);
      })
  );

  it.effect(
    "should never refuse a Visit when the platform has no Web Locks",
    () =>
      Effect.gen(function* () {
        vi.stubGlobal("navigator", {});
        const lock = makeWebVisitLock("visit-lock-test-none");
        const first = yield* refusal(lock, "a");
        const second = yield* refusal(lock, "a");
        first.release();
        second.release();

        expect([
          Deferred.isDoneUnsafe(first.refused),
          Deferred.isDoneUnsafe(second.refused),
        ]).toEqual([false, false]);
      })
  );
});
