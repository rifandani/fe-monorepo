import { describe, expect, it } from "@effect/vitest";
import { fc, test } from "@fast-check/vitest";
import { ioPropertyOptions } from "@test/arbitraries";
import { recordingTelemetry } from "@test/telemetry";
import { Effect, Exit, Fiber, Layer, Option, Predicate, Schema } from "effect";
import type { Tracer } from "effect";
import { TestClock } from "effect/testing";

import { enrichTelemetry } from "./enrichment.ts";
import {
  makeNavigation,
  routeTemplateOfRouteId,
  routeTemplateOfSegments,
} from "./navigation.ts";

const paramName = fc.stringMatching(/^[a-z][a-zA-Z0-9]{0,8}$/u);
const staticSegment = fc.stringMatching(/^[a-z][a-z0-9-]{0,8}$/u);

describe("routeTemplateOfRouteId", () => {
  test.each([
    ["/", "/"],
    ["__root__", "/"],
    ["/login", "/login"],
    ["/users/$id", "/users/{id}"],
    ["/users/$id/", "/users/{id}"],
    ["/files/$", "/files/{splat}"],
    ["/_auth/dashboard", "/dashboard"],
    ["/(admin)/settings", "/settings"],
    ["/posts/{-$page}", "/posts/{page}"],
    ["/posts/{$slug}.html", "/posts/{slug}"],
  ])("should map the route id %s to %s", (routeId, template) => {
    expect(routeTemplateOfRouteId(routeId)).toBe(template);
  });

  test.prop([
    fc.array(
      fc.oneof(
        staticSegment,
        paramName.map((name) => `$${name}`)
      )
    ),
  ])(
    "should give a template with no param marker, query or hash for any route id",
    (segments) => {
      expect(routeTemplateOfRouteId(`/${segments.join("/")}`)).toMatch(
        /^\/[^$?#[\]]*$/u
      );
    }
  );
});

describe("routeTemplateOfSegments", () => {
  test.each([
    [[], "/"],
    [["index"], "/"],
    [["(tabs)"], "/"],
    [["(tabs)", "profile"], "/profile"],
    [["users", "[id]"], "/users/{id}"],
    [["[...unmatched]"], "/{unmatched}"],
    [["login"], "/login"],
  ])("should map the segments %j to %s", (segments, template) => {
    expect(routeTemplateOfSegments(segments)).toBe(template);
  });

  test.prop([
    fc.array(
      fc.oneof(
        staticSegment,
        paramName.map((name) => `[${name}]`),
        paramName.map((name) => `(${name})`)
      )
    ),
  ])(
    "should give a template with no group, param marker, query or hash for any segments",
    (segments) => {
      expect(routeTemplateOfSegments(segments)).toMatch(/^\/[^$?#[\]()]*$/u);
    }
  );
});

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
          .start("/users/{id}")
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
          .start("/")
          .pipe(
            Effect.andThen(navigation.start("/login")),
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
          yield* navigation.start("/users/{id}");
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
          yield* navigation.start("/slow");
          const settled = yield* Effect.forkChild(navigation.settle);
          yield* TestClock.adjust("9 seconds");
          expect(openSpans(spans)).toEqual(["navigate /slow"]);
          yield* TestClock.adjust("1 second");
          yield* Fiber.join(settled);
        }).pipe(Effect.provide(layer));

        expect(openSpans(spans)).toEqual([]);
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
            : navigation.start(command)
        ).pipe(Effect.provide(layer));

        expect(openSpans(spans).length).toBeLessThanOrEqual(1);
      }),
    ioPropertyOptions()
  );
});
