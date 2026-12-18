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
import { Effect, Layer } from "effect";

const otelTelemetry = () => {
  const spanExporter = new InMemorySpanExporter();
  const logExporter = new InMemoryLogRecordExporter();

  const layer = enrichTelemetry({
    attributes: [() => ({ "session.id": "visit-1" })],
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

  return { layer, logExporter, spanExporter };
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
});
