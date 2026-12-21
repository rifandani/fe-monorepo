import { describe, expect, it } from "@effect/vitest";
import { clearIdentity, identify } from "@maple-dev/effect-sdk/client";
import { makeNavigation } from "@workspace/core/telemetry/navigation";
import { routeTemplateSchema } from "@workspace/core/telemetry/route-template";
import { Effect, Fiber, Metric, Schema } from "effect";
import { OtlpExporter } from "effect/observability";
import { TestClock } from "effect/testing";
import { afterEach, beforeEach, vi } from "vitest";

import { makeMapleTelemetry } from "./maple-telemetry";

const otlpItemSchema = Schema.Struct({
  name: Schema.optional(Schema.String),
  spanId: Schema.optional(Schema.String),
  parentSpanId: Schema.optional(Schema.String),
  traceId: Schema.optional(Schema.String),
  attributes: Schema.optional(
    Schema.Array(
      Schema.Struct({
        key: Schema.String,
        value: Schema.Struct({ stringValue: Schema.optional(Schema.String) }),
      })
    )
  ),
});

type OtlpItem = typeof otlpItemSchema.Type;

const items = Schema.Array(otlpItemSchema);

const tracesSchema = Schema.Struct({
  resourceSpans: Schema.Array(
    Schema.Struct({ scopeSpans: Schema.Array(Schema.Struct({ spans: items })) })
  ),
});

const logsSchema = Schema.Struct({
  resourceLogs: Schema.Array(
    Schema.Struct({
      scopeLogs: Schema.Array(Schema.Struct({ logRecords: items })),
    })
  ),
});

const dataPoints = Schema.optional(Schema.Struct({ dataPoints: items }));

const metricsSchema = Schema.Struct({
  resourceMetrics: Schema.Array(
    Schema.Struct({
      scopeMetrics: Schema.Array(
        Schema.Struct({
          metrics: Schema.Array(
            Schema.Struct({
              sum: dataPoints,
              gauge: dataPoints,
              histogram: dataPoints,
            })
          ),
        })
      ),
    })
  ),
});

const posts: { url: string; text: string }[] = [];

beforeEach(() => {
  posts.length = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      posts.push({ url, text: await new Response(init.body).text() });

      return await Promise.resolve(new Response(null, { status: 200 }));
    })
  );
});

afterEach(() => {
  clearIdentity();
  vi.unstubAllGlobals();
});

const bodiesOf = <A>(path: string, schema: Schema.Codec<A, unknown>) =>
  posts.flatMap((post) =>
    new URL(post.url).pathname === path
      ? [Schema.decodeSync(Schema.fromJsonString(schema))(post.text)]
      : []
  );

const exportedSpans = () =>
  bodiesOf("/v1/traces", tracesSchema).flatMap((body) =>
    body.resourceSpans.flatMap((resource) =>
      resource.scopeSpans.flatMap((scope) => scope.spans)
    )
  );

const exportedLogs = () =>
  bodiesOf("/v1/logs", logsSchema).flatMap((body) =>
    body.resourceLogs.flatMap((resource) =>
      resource.scopeLogs.flatMap((scope) => scope.logRecords)
    )
  );

const exportedMetricPoints = () =>
  bodiesOf("/v1/metrics", metricsSchema).flatMap((body) =>
    body.resourceMetrics.flatMap((resource) =>
      resource.scopeMetrics.flatMap((scope) =>
        scope.metrics.flatMap((metric) => [
          ...(metric.sum?.dataPoints ?? []),
          ...(metric.gauge?.dataPoints ?? []),
          ...(metric.histogram?.dataPoints ?? []),
        ])
      )
    )
  );

const attribute = (item: OtlpItem | undefined, key: string) =>
  item?.attributes?.find((entry) => entry.key === key)?.value.stringValue;

const send = Effect.gen(function* () {
  const flusher = yield* OtlpExporter.Flusher;

  yield* flusher.flush;
});

const telemetry = (navigation = makeNavigation({ busy: () => false })) => ({
  layer: makeMapleTelemetry({
    maple: {
      serviceName: "@workspace/spa",
      endpoint: "http://maple.test",
      replay: { enabled: false },
    },
    logAttributes: [() => ({ "test.log": "yes" })],
    parent: navigation.parent,
  }),
  navigation,
});

describe("makeMapleTelemetry", () => {
  it.effect("should export each span one time, with its own name", () =>
    Effect.gen(function* () {
      const { layer } = telemetry();

      yield* Effect.void.pipe(
        Effect.withSpan("http.client GET /products"),
        Effect.andThen(send),
        Effect.provide(layer)
      );

      expect(exportedSpans().map((span) => span.name)).toEqual([
        "http.client GET /products",
      ]);
    })
  );

  it.effect(
    "should put the identified user.id on spans, and no user.id after clearIdentity",
    () =>
      Effect.gen(function* () {
        const { layer } = telemetry();

        yield* Effect.sync(() => {
          identify("42");
        }).pipe(
          Effect.andThen(Effect.void.pipe(Effect.withSpan("signed in"))),
          Effect.andThen(
            Effect.sync(() => {
              clearIdentity();
            })
          ),
          Effect.andThen(Effect.void.pipe(Effect.withSpan("signed out"))),
          Effect.andThen(send),
          Effect.provide(layer)
        );

        expect(
          exportedSpans().map((span) => [span.name, attribute(span, "user.id")])
        ).toEqual([
          ["signed in", "42"],
          ["signed out", undefined],
        ]);
      })
  );

  it.effect("should add the log attributes to logs and not to spans", () =>
    Effect.gen(function* () {
      const { layer } = telemetry();

      yield* Effect.logError("boom").pipe(
        Effect.withSpan("work"),
        Effect.andThen(send),
        Effect.provide(layer)
      );

      expect({
        log: exportedLogs().map((log) => attribute(log, "test.log")),
        span: exportedSpans().map((span) => attribute(span, "test.log")),
      }).toEqual({ log: ["yes"], span: [undefined] });
    })
  );

  it.effect("should put no user.id and no session.id on metrics", () =>
    Effect.gen(function* () {
      const { layer } = telemetry();
      identify("42");

      yield* Metric.update(Metric.counter("test.requests"), 1).pipe(
        Effect.withSpan("work"),
        Effect.andThen(send),
        Effect.provide(layer)
      );

      const keys = exportedMetricPoints().flatMap((point) =>
        (point.attributes ?? []).map((entry) => entry.key)
      );

      expect({
        points: exportedMetricPoints().length > 0,
        identity: keys.filter(
          (key) => key === "user.id" || key === "session.id"
        ),
      }).toEqual({ points: true, identity: [] });
    })
  );

  it.effect(
    "should export a span with no parent as a child of the open navigate span",
    () =>
      Effect.gen(function* () {
        const { layer, navigation } = telemetry();

        yield* Effect.gen(function* () {
          yield* navigation.start(routeTemplateSchema.make("/users/{id}"));
          yield* Effect.void.pipe(Effect.withSpan("userApi.getDetail"));
          const settled = yield* Effect.forkChild(navigation.settle);
          yield* TestClock.adjust("1 second");
          yield* Fiber.join(settled);
          yield* send;
        }).pipe(Effect.provide(layer));

        const spans = new Map(
          exportedSpans().map((span) => [span.name, span] as const)
        );

        const request = spans.get("userApi.getDetail");
        const navigate = spans.get("navigate /users/{id}");

        expect([request?.traceId, request?.parentSpanId]).toEqual([
          navigate?.traceId,
          navigate?.spanId,
        ]);
      })
  );
});
