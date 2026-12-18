import * as WebSdk from "@effect/opentelemetry/WebSdk";
import { diag, DiagConsoleLogger, DiagLogLevel } from "@opentelemetry/api";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { BatchLogRecordProcessor } from "@opentelemetry/sdk-logs";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-web";
import { deploymentEnvironmentAttributes } from "@workspace/core/telemetry/deployment-environment";
import { enrichTelemetry } from "@workspace/core/telemetry/enrichment";
import { toHeaderRecord } from "@workspace/core/telemetry/otlp-headers";
import { userAttributes } from "@workspace/core/telemetry/user";
import { visitAttributes } from "@workspace/core/telemetry/visit";
import { Effect, Layer, Option } from "effect";

import { env, EnvConfig } from "@/lib/layers/env";
import type { otelLogLevels } from "@/lib/layers/env";
import { navigation } from "@/lib/layers/navigation";
import { persistence } from "@/lib/layers/persistence";
import { visit } from "@/lib/layers/visit";
import { SERVICE_NAME, SERVICE_VERSION } from "@/shared/constants/global";

const { otelEndpoint } = env;

const headers = Option.match(env.otelHeaders, {
  onNone: () => ({}),
  onSome: toHeaderRecord,
});

const logLevelMap = {
  ALL: DiagLogLevel.ALL,
  DEBUG: DiagLogLevel.DEBUG,
  ERROR: DiagLogLevel.ERROR,
  INFO: DiagLogLevel.INFO,
  NONE: DiagLogLevel.NONE,
  VERBOSE: DiagLogLevel.VERBOSE,
  WARN: DiagLogLevel.WARN,
} satisfies Record<(typeof otelLogLevels)[number], DiagLogLevel>;

const metricReader = new PeriodicExportingMetricReader({
  exportIntervalMillis: 10_000,
  exporter: new OTLPMetricExporter({
    headers,
    url: `${otelEndpoint}/v1/metrics`,
  }),
});

const spanProcessor = new BatchSpanProcessor(
  new OTLPTraceExporter({ headers, url: `${otelEndpoint}/v1/traces` })
);

const logRecordProcessor = new BatchLogRecordProcessor({
  exporter: new OTLPLogExporter({ headers, url: `${otelEndpoint}/v1/logs` }),
});

export const bufferedExporters = [
  spanProcessor,
  metricReader,
  logRecordProcessor,
] as const;

const browserAttributes = () => ({
  "browser.language": globalThis.navigator?.language ?? "unknown",
  "user_agent.original": globalThis.navigator?.userAgent ?? "unknown",
});

const WebSdkLive = WebSdk.layer(
  Effect.gen(function* () {
    const logLevel = yield* EnvConfig.otelLogLevel;

    diag.setLogger(new DiagConsoleLogger(), logLevelMap[logLevel]);

    return {
      resource: {
        serviceName: SERVICE_NAME,
        serviceVersion: SERVICE_VERSION,
        attributes: {
          ...browserAttributes(),
          ...deploymentEnvironmentAttributes({
            development: import.meta.env.DEV,
          }),
        },
      },
      spanProcessor,
      metricReader,
      logRecordProcessor,
    };
  })
);

export const TelemetryLive = enrichTelemetry({
  attributes: [visitAttributes(visit), userAttributes(persistence)],
  parent: navigation.parent,
}).pipe(Layer.provideMerge(WebSdkLive));
