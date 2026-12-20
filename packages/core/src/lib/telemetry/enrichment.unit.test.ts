import { describe, expect, it } from "@effect/vitest";
import { recordingTelemetry } from "@test/telemetry";
import { Effect, Layer, Metric, Option, Predicate, Tracer } from "effect";

import { enrichTelemetry } from "./enrichment.ts";

const counterSource = () => {
  let count = 0;

  return () => {
    count += 1;

    return { "test.count": String(count) };
  };
};

describe("enrichTelemetry", () => {
  it.effect(
    "should add the attributes of each source to each span when it starts",
    () =>
      Effect.gen(function* () {
        const base = recordingTelemetry();

        const enriched = enrichTelemetry({
          attributes: [counterSource(), () => ({ "test.fixed": "yes" })],
        }).pipe(Layer.provideMerge(base.layer));

        yield* Effect.void.pipe(
          Effect.withSpan("first"),
          Effect.andThen(Effect.void.pipe(Effect.withSpan("second"))),
          Effect.provide(enriched)
        );

        expect(
          base.spans.map((span) => [
            span.name,
            span.attributes.get("test.count"),
            span.attributes.get("test.fixed"),
          ])
        ).toEqual([
          ["first", "1", "yes"],
          ["second", "2", "yes"],
        ]);
      })
  );

  it.effect("should keep the parent of a child span", () =>
    Effect.gen(function* () {
      const base = recordingTelemetry();

      const enriched = enrichTelemetry({
        attributes: [() => ({ "test.fixed": "yes" })],
      }).pipe(Layer.provideMerge(base.layer));

      yield* Effect.void.pipe(
        Effect.withSpan("child"),
        Effect.withSpan("parent"),
        Effect.provide(enriched)
      );

      const [parent, child] = base.spans;
      expect(child?.parent).toEqual(Option.some(parent));
    })
  );

  it.effect(
    "should give the parent of the enrichment to a span with no parent, and keep a parent or a root",
    () =>
      Effect.gen(function* () {
        const base = recordingTelemetry();

        const outer = Tracer.externalSpan({
          spanId: "outer",
          traceId: "trace",
        });

        const enriched = enrichTelemetry({
          attributes: [],
          parent: () => Option.some(outer),
        }).pipe(Layer.provideMerge(base.layer));

        yield* Effect.void.pipe(
          Effect.withSpan("orphan"),
          Effect.andThen(
            Effect.void.pipe(Effect.withSpan("child"), Effect.withSpan("own"))
          ),
          Effect.andThen(
            Effect.void.pipe(Effect.withSpan("root", { root: true }))
          ),
          Effect.provide(enriched)
        );

        const parentNames = Object.fromEntries(
          base.spans.map((span) => [
            span.name,
            Option.match(span.parent, {
              onNone: () => "none",
              onSome: (parent) =>
                Predicate.isTagged(parent, "Span")
                  ? parent.name
                  : parent.spanId,
            }),
          ])
        );

        expect(parentNames).toEqual({
          child: "own",
          orphan: "outer",
          own: "outer",
          root: "none",
        });
      })
  );

  it.effect("should keep the context hook of the base tracer", () =>
    Effect.gen(function* () {
      const base = recordingTelemetry();
      let contextCalls = 0;

      const hooked = Tracer.make({
        span: (options) => new Tracer.NativeSpan(options),
        context: (primitive, fiber) => {
          contextCalls += 1;

          return primitive["~effect/Effect/evaluate"](fiber);
        },
      });

      const enriched = enrichTelemetry({ attributes: [] }).pipe(
        Layer.provideMerge(
          Layer.mergeAll(base.layer, Layer.succeed(Tracer.Tracer, hooked))
        )
      );

      yield* Effect.void.pipe(
        Effect.withSpan("hooked"),
        Effect.provide(enriched)
      );

      expect(contextCalls).toBeGreaterThan(0);
    })
  );

  it.effect(
    "should add the attributes to each log when it is written, and keep its own annotations",
    () =>
      Effect.gen(function* () {
        const base = recordingTelemetry();

        const enriched = enrichTelemetry({
          attributes: [counterSource()],
        }).pipe(Layer.provideMerge(base.layer));

        yield* Effect.logInfo("first").pipe(
          Effect.annotateLogs({ "test.own": "kept" }),
          Effect.andThen(Effect.logInfo("second")),
          Effect.provide(enriched)
        );

        expect(base.logs.map((log) => log.annotations)).toEqual([
          { "test.count": "1", "test.own": "kept" },
          { "test.count": "2" },
        ]);
      })
  );

  it.effect(
    "should add the log attributes to each log and not to spans",
    () =>
      Effect.gen(function* () {
        const base = recordingTelemetry();

        const enriched = enrichTelemetry({
          attributes: [() => ({ "test.both": "yes" })],
          logAttributes: [() => ({ "test.log": "only" })],
        }).pipe(Layer.provideMerge(base.layer));

        yield* Effect.logInfo("inside").pipe(
          Effect.withSpan("work"),
          Effect.provide(enriched)
        );

        expect({
          log: base.logs.map((log) => log.annotations),
          span: base.spans.map((span) => Object.fromEntries(span.attributes)),
        }).toEqual({
          log: [{ "test.both": "yes", "test.log": "only" }],
          span: [{ "test.both": "yes" }],
        });
      })
  );

  it.effect("should not add the attributes to metrics", () =>
    Effect.gen(function* () {
      const base = recordingTelemetry();

      const enriched = enrichTelemetry({
        attributes: [() => ({ "test.fixed": "yes" })],
      }).pipe(Layer.provideMerge(base.layer));

      const counter = Metric.counter("test.counter");

      const snapshots = yield* Metric.update(counter, 1).pipe(
        Effect.andThen(Metric.snapshot),
        Effect.provide(enriched)
      );

      expect(
        snapshots
          .filter((snapshot) => snapshot.id === "test.counter")
          .map((snapshot) => snapshot.attributes)
      ).toEqual([undefined]);
    })
  );
});
