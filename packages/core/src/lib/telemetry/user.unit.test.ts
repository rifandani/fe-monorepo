import { describe, expect, it } from "@effect/vitest";
import { recordingTelemetry } from "@test/telemetry";
import type { AuthLoginResponseSchema } from "@workspace/core/auth/schemas";
import { makePersistence } from "@workspace/core/persistence/persistence";
import { Effect, Layer } from "effect";
import { KeyValueStore } from "effect/persistence";

import { enrichTelemetry } from "./enrichment.ts";
import { userAttributes } from "./user.ts";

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

const signedIn = {
  accessToken: "access",
  email: "emily@example.com",
  firstName: "Emily",
  gender: "female",
  id: 42,
  image: "https://example.com/emily.png",
  lastName: "Johnson",
  refreshToken: "refresh",
  username: "emilys",
} as AuthLoginResponseSchema;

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
});
