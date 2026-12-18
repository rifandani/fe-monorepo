import { describe, expect, it } from "@effect/vitest";
import { recordingLogger, recordingTracer } from "@test/telemetry";
import { Effect, Layer, Metric, Option, Tracer } from "effect";

import { enrichTelemetry } from "./enrichment.ts";

const baseTelemetry = () => {
  const { spans, tracer } = recordingTracer();
  const { layer, logs } = recordingLogger();

  return {
    layer: Layer.mergeAll(Layer.succeed(Tracer.Tracer, tracer), layer),
    logs,
    spans,
  };
};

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
        const base = baseTelemetry();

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
      const base = baseTelemetry();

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

  it.effect("should keep the context hook of the base tracer", () =>
    Effect.gen(function* () {
      const base = baseTelemetry();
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
        const base = baseTelemetry();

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

  it.effect("should not add the attributes to metrics", () =>
    Effect.gen(function* () {
      const base = baseTelemetry();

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
