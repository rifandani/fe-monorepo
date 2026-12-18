import * as WebSdk from "@effect/opentelemetry/WebSdk";
import { describe, expect, it } from "@effect/vitest";
import {
  InMemoryLogRecordExporter,
  SimpleLogRecordProcessor,
} from "@opentelemetry/sdk-logs";
import {
  InMemorySpanExporter,
  SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-web";
import { enrichTelemetry } from "@workspace/core/telemetry/enrichment";
import { makeNavigation } from "@workspace/core/telemetry/navigation";
import { routeTemplateSchema } from "@workspace/core/telemetry/route-template";
import { Effect, Fiber, Layer } from "effect";
import { TestClock } from "effect/testing";

const otelTelemetry = () => {
  const spanExporter = new InMemorySpanExporter();
  const logExporter = new InMemoryLogRecordExporter();
  const navigation = makeNavigation({ busy: () => false });

  const layer = enrichTelemetry({
    attributes: [() => ({ "session.id": "visit-1" })],
    parent: navigation.parent,
  }).pipe(
    Layer.provideMerge(
      WebSdk.layer(() => ({
        resource: { serviceName: "test" },
        spanProcessor: new SimpleSpanProcessor(spanExporter),
        logRecordProcessor: new SimpleLogRecordProcessor({
          exporter: logExporter,
        }),
      }))
    )
  );

  return { layer, logExporter, navigation, spanExporter };
};

describe("enrichTelemetry over the OpenTelemetry web SDK", () => {
  it.effect(
    "should export spans and logs with the attributes, and keep the parent of each span",
    () =>
      Effect.gen(function* () {
        const { layer, logExporter, spanExporter } = otelTelemetry();

        const exported = yield* Effect.logError("boom").pipe(
          Effect.withSpan("child"),
          Effect.withSpan("parent"),
          Effect.andThen(
            Effect.sync(() => ({
              logs: logExporter.getFinishedLogRecords(),
              spans: spanExporter.getFinishedSpans(),
            }))
          ),
          Effect.provide(layer)
        );

        const spans = new Map(
          exported.spans.map((span) => [span.name, span] as const)
        );

        const parent = spans.get("parent");
        const child = spans.get("child");
        expect(parent?.attributes["session.id"]).toBe("visit-1");
        expect(child?.attributes["session.id"]).toBe("visit-1");
        expect(child?.parentSpanContext?.spanId).toBe(
          parent?.spanContext().spanId
        );
        expect(
          exported.logs.map((record) => record.attributes["session.id"])
        ).toEqual(["visit-1"]);
      })
  );

  it.effect(
    "should export a span with no parent as a child of the open navigate span, in its trace",
    () =>
      Effect.gen(function* () {
        const { layer, navigation, spanExporter } = otelTelemetry();

        const exported = yield* Effect.gen(function* () {
          yield* navigation.start(routeTemplateSchema.make("/users/{id}"));
          yield* Effect.void.pipe(Effect.withSpan("userApi.getDetail"));
          const settled = yield* Effect.forkChild(navigation.settle);
          yield* TestClock.adjust("1 second");
          yield* Fiber.join(settled);

          return spanExporter.getFinishedSpans().map((span) => ({
            name: span.name,
            parentSpanId: span.parentSpanContext?.spanId,
            spanId: span.spanContext().spanId,
            traceId: span.spanContext().traceId,
          }));
        }).pipe(Effect.provide(layer));

        const [request, navigate] = exported;
        expect(exported.map((span) => span.name)).toEqual([
          "userApi.getDetail",
          "navigate /users/{id}",
        ]);
        expect([request?.traceId, request?.parentSpanId]).toEqual([
          navigate?.traceId,
          navigate?.spanId,
        ]);
      })
  );
});
