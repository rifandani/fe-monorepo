import {
  allEnvVars,
  makeEnvVar,
  makeOptionalEnvVar,
} from "@workspace/core/config/env-var";
import { urlStringSchema } from "@workspace/core/http/schemas";
import { otlpHeadersSchema } from "@workspace/core/telemetry/otlp-headers";
import { ConfigProvider, Effect } from "effect";
import type { Config } from "effect";

const env = {
  EXPO_PUBLIC_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL,
  EXPO_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT:
    process.env.EXPO_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT,
  EXPO_PUBLIC_OTEL_EXPORTER_OTLP_HEADERS:
    process.env.EXPO_PUBLIC_OTEL_EXPORTER_OTLP_HEADERS,
};

export const envConfigProvider = ConfigProvider.fromUnknown(env);

const envSource = {
  values: env,
  fix: (name: string) =>
    `set ${name} in the EAS project env, then run bun expo env:pull:dev (see "Environment Variables" in apps/expo/README.md)`,
};

const envVar = makeEnvVar(envSource);
const optionalEnvVar = makeOptionalEnvVar(envSource);

export const EnvConfig = {
  apiBaseUrl: envVar(urlStringSchema, "EXPO_PUBLIC_API_BASE_URL"),
  otelEndpoint: optionalEnvVar(
    urlStringSchema,
    "EXPO_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT"
  ),
  otelHeaders: optionalEnvVar(
    otlpHeadersSchema,
    "EXPO_PUBLIC_OTEL_EXPORTER_OTLP_HEADERS"
  ),
} as const;

const readEnv = <A>(config: Config.Config<A>): A =>
  Effect.runSync(config.parse(envConfigProvider));

readEnv(allEnvVars(EnvConfig));
