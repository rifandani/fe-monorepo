import { describe, expect, it } from "@effect/vitest";
import { ioPropertyOptions } from "@test/arbitraries";
import { recordingTelemetry } from "@test/telemetry";
import { makeTestQueryClient } from "@workspace/core/utils/test-query-client";
import { Effect, Exit, Fiber, Layer, Option, Predicate, Schema } from "effect";
import type { Tracer } from "effect";
import { TestClock } from "effect/testing";

import { enrichTelemetry } from "./enrichment.ts";
import { makeNavigation, queryClientBusy } from "./navigation.ts";
import { routeTemplateSchema } from "./route-template.ts";

const route = (value: string) => routeTemplateSchema.make(value);

const endOf = (span: Tracer.NativeSpan) =>
  Predicate.isTagged(span.status, "Ended")
    ? Exit.isSuccess(span.status.exit)
      ? "ok"
      : "superseded"
    : "open";

const openSpans = (spans: readonly Tracer.NativeSpan[]) =>
  spans.flatMap((span) => (endOf(span) === "open" ? [span.name] : []));

const endExits = (spans: readonly Tracer.NativeSpan[]) =>
  spans.map((span) => [span.name, endOf(span)]);

const parentOf = (spans: readonly Tracer.NativeSpan[], name: string) =>
  Option.match(
    Option.flatMap(
      Option.fromUndefinedOr(spans.find((span) => span.name === name)),
      (span) => span.parent
    ),
    {
      onNone: () => "none",
      onSome: (parent) =>
        Predicate.isTagged(parent, "Span") ? parent.name : "external",
    }
  );

const withNavigation = (busy: () => boolean = () => false) => {
  const telemetry = recordingTelemetry();
  const navigation = makeNavigation({ busy });

  const layer = enrichTelemetry({
    attributes: [],
    parent: navigation.parent,
  }).pipe(Layer.provideMerge(telemetry.layer));

  return { layer, navigation, spans: telemetry.spans };
};

describe("makeNavigation", () => {
  it.effect(
    "should make one root navigate span for a route change, also inside another span",
    () =>
      Effect.gen(function* () {
        const { layer, navigation, spans } = withNavigation();

        yield* navigation
          .start(route("/users/{id}"))
          .pipe(Effect.withSpan("click"), Effect.provide(layer));

        expect(parentOf(spans, "navigate /users/{id}")).toBe("none");
        expect(openSpans(spans)).toEqual(["navigate /users/{id}"]);
      })
  );

  it.effect(
    "should end the open navigate span when the next route change starts",
    () =>
      Effect.gen(function* () {
        const { layer, navigation, spans } = withNavigation();

        yield* navigation
          .start(route("/"))
          .pipe(
            Effect.andThen(navigation.start(route("/login"))),
            Effect.provide(layer)
          );

        expect(endExits(spans)).toEqual([
          ["navigate /", "superseded"],
          ["navigate /login", "open"],
        ]);
      })
  );

  it.effect(
    "should make each span that starts with no parent while the route loads a child of its navigate span",
    () =>
      Effect.gen(function* () {
        let fetching = true;
        const { layer, navigation, spans } = withNavigation(() => fetching);

        yield* Effect.gen(function* () {
          yield* navigation.start(route("/users/{id}"));
          const settled = yield* Effect.forkChild(navigation.settle);
          yield* Effect.void.pipe(Effect.withSpan("userApi.getDetail"));
          fetching = false;
          yield* TestClock.adjust("1 second");
          yield* Fiber.join(settled);
          yield* Effect.void.pipe(Effect.withSpan("background refetch"));
        }).pipe(Effect.provide(layer));

        expect([
          parentOf(spans, "userApi.getDetail"),
          parentOf(spans, "background refetch"),
        ]).toEqual(["navigate /users/{id}", "none"]);
        expect(endExits(spans)).toContainEqual(["navigate /users/{id}", "ok"]);
      })
  );

  it.effect(
    "should keep the navigate span open while a request is in flight, and end it at the time limit",
    () =>
      Effect.gen(function* () {
        const { layer, navigation, spans } = withNavigation(() => true);

        yield* Effect.gen(function* () {
          yield* navigation.start(route("/slow"));
          const settled = yield* Effect.forkChild(navigation.settle);
          yield* TestClock.adjust("9 seconds");
          expect(openSpans(spans)).toEqual(["navigate /slow"]);
          yield* TestClock.adjust("1 second");
          yield* Fiber.join(settled);
        }).pipe(Effect.provide(layer));

        expect(openSpans(spans)).toEqual([]);
      })
  );

  it.effect("should settle at once when no route change started", () =>
    Effect.gen(function* () {
      const { layer, navigation, spans } = withNavigation();

      const settled = yield* Effect.forkChild(
        navigation.settle.pipe(Effect.provide(layer))
      );

      yield* TestClock.adjust(0);

      expect(settled.pollUnsafe()).toEqual(Exit.void);
      expect(spans).toEqual([]);
    })
  );

  it.effect.prop(
    "should never leave more than one navigate span open, in any order of route changes and settles",
    [
      Schema.Array(
        Schema.Literals(["/", "/login", "/users/{id}", "settle"])
      ).check(Schema.isMaxLength(20)),
    ],
    ([commands]) =>
      Effect.gen(function* () {
        const { layer, navigation, spans } = withNavigation();

        yield* Effect.forEach(commands, (command) =>
          command === "settle"
            ? Effect.forkChild(navigation.settle).pipe(
                Effect.andThen((fiber) =>
                  TestClock.adjust("1 second").pipe(
                    Effect.andThen(Fiber.join(fiber))
                  )
                )
              )
            : navigation.start(route(command))
        ).pipe(Effect.provide(layer));

        expect(openSpans(spans).length).toBeLessThanOrEqual(1);
      }),
    ioPropertyOptions()
  );
});

describe("queryClientBusy", () => {
  it.effect(
    "should tell that a route is busy only while a query is in flight",
    () =>
      Effect.gen(function* () {
        const queryClient = makeTestQueryClient();
        const busy = queryClientBusy(queryClient);
        const response = Promise.withResolvers<string>();

        const before = busy();

        const fetching = queryClient.query({
          queryFn: async () => await response.promise,
          queryKey: ["route"],
        });

        const during = busy();
        response.resolve("loaded");
        yield* Effect.promise(async () => await fetching);

        expect([before, during, busy()]).toEqual([false, true, false]);
      })
  );
});
