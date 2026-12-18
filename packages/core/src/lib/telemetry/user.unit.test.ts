import { describe, expect, it } from "@effect/vitest";
import { ioPropertyOptions, signedInSessionArbitrary } from "@test/arbitraries";
import { recordingTelemetry } from "@test/telemetry";
import { authLoginResponseSchema } from "@workspace/core/auth/schemas";
import type { AuthLoginResponseSchema } from "@workspace/core/auth/schemas";
import { makePersistence } from "@workspace/core/persistence/persistence";
import {
  endSession,
  Session,
  startSession,
} from "@workspace/core/session/session";
import { SessionRefresh } from "@workspace/core/session/session-refresh";
import { Effect, Layer, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";

import { recordException } from "./defect.ts";
import { enrichTelemetry } from "./enrichment.ts";
import { userAttributes } from "./user.ts";
import { makeVisit, visitAttributes } from "./visit.ts";
import type { VisitStorage } from "./visit.ts";

const memoryStorage = (): VisitStorage => {
  const values = new Map<string, string>();

  return {
    get: (key) => values.get(key),
    set: (key, value) => {
      values.set(key, value);
    },
  };
};

const storeWith = (session: AuthLoginResponseSchema | null) => {
  const persistence = makePersistence(
    {
      session: KeyValueStore.layerMemory,
      preferences: KeyValueStore.layerMemory,
    },
    { defaultLocale: () => "en-us" }
  );

  persistence.registry.set(persistence.sessionAtom, session);

  return persistence;
};

const signedIn = Schema.decodeSync(authLoginResponseSchema)({
  accessToken: "access",
  email: "emily@example.com",
  firstName: "Emily",
  gender: "female",
  id: 42,
  image: "https://example.com/emily.png",
  lastName: "Johnson",
  refreshToken: "refresh",
  username: "emilys",
});

const sessionLayer = (
  store: ReturnType<typeof storeWith>,
  onEnd: Effect.Effect<void> = Effect.void
) =>
  Session.layer(store, { onEnd }).pipe(
    Layer.provide(Layer.succeed(SessionRefresh, SessionRefresh.rejecting))
  );

const personalKey = /^(?:enduser\.|user\.(?!id$))/u;

const telemetryFor = (store: ReturnType<typeof storeWith>) => {
  const base = recordingTelemetry();

  return {
    ...base,
    layer: enrichTelemetry({ attributes: [userAttributes(store)] }).pipe(
      Layer.provideMerge(base.layer)
    ),
  };
};

const work = Effect.logError("boom").pipe(Effect.withSpan("work"));

describe("userAttributes", () => {
  it.effect(
    "should put the opaque id of the Session on each span and log as user.id",
    () =>
      Effect.gen(function* () {
        const { layer, logs, spans } = telemetryFor(storeWith(signedIn));

        yield* work.pipe(Effect.provide(layer));

        expect(spans.map((span) => span.attributes.get("user.id"))).toEqual([
          "42",
        ]);
        expect(logs.map((log) => log.annotations["user.id"])).toEqual(["42"]);
      })
  );

  it.effect("should not put user.id on spans and logs with no Session", () =>
    Effect.gen(function* () {
      const { layer, logs, spans } = telemetryFor(storeWith(null));

      yield* work.pipe(Effect.provide(layer));

      expect(spans.map((span) => span.attributes.has("user.id"))).toEqual([
        false,
      ]);
      expect(logs.map((log) => "user.id" in log.annotations)).toEqual([false]);
    })
  );

  it.effect(
    "should give the next span no user.id and a new Visit after End Session",
    () =>
      Effect.gen(function* () {
        const store = storeWith(signedIn);
        const visit = yield* makeVisit(memoryStorage());
        const base = recordingTelemetry();

        const session = sessionLayer(
          store,
          Effect.sync(() => {
            visit.renew();
          })
        );

        const layer = enrichTelemetry({
          attributes: [visitAttributes(visit), userAttributes(store)],
        }).pipe(Layer.provideMerge(base.layer), Layer.merge(session));

        yield* Effect.void.pipe(
          Effect.withSpan("before"),
          Effect.andThen(endSession),
          Effect.andThen(Effect.void.pipe(Effect.withSpan("after"))),
          Effect.provide(layer)
        );

        const [before, after] = ["before", "after"].map((name) =>
          base.spans.find((span) => span.name === name)
        );

        expect([
          before?.attributes.get("user.id"),
          after?.attributes.get("user.id"),
        ]).toEqual(["42", undefined]);
        expect(after?.attributes.get("session.id")).not.toBe(
          before?.attributes.get("session.id")
        );
      })
  );

  it.effect.prop(
    "should never put the name, email or username of the Session on a span or log",
    [signedInSessionArbitrary],
    ([session]) =>
      Effect.gen(function* () {
        const store = storeWith(null);
        const visit = yield* makeVisit(memoryStorage());
        const base = recordingTelemetry();

        const layer = enrichTelemetry({
          attributes: [visitAttributes(visit), userAttributes(store)],
        }).pipe(
          Layer.provideMerge(base.layer),
          Layer.merge(sessionLayer(store))
        );

        yield* startSession(session).pipe(
          Effect.andThen(Effect.logInfo("signed in")),
          Effect.andThen(
            recordException("defect", { message: "the profile page broke" })
          ),
          Effect.withSpan("work"),
          Effect.provide(layer)
        );

        const names = new Set(
          [session.firstName, session.lastName, session.username].filter(
            (value) => value !== "" && value !== String(session.id)
          )
        );

        const attributes = [
          ...base.spans.flatMap((span) => [...span.attributes]),
          ...base.logs.flatMap((log) => Object.entries(log.annotations)),
        ].map(([key, value]) => [key, String(value)] as const);

        const leaked = attributes.filter(
          ([key, value]) =>
            personalKey.test(key) ||
            names.has(value) ||
            value.includes(session.email)
        );

        expect(leaked).toEqual([]);
        expect(
          attributes.filter(([key]) => key === "user.id").length
        ).toBeGreaterThan(0);
      }),
    ioPropertyOptions()
  );
});
