import { deploymentEnvironmentAttributes } from "@workspace/core/telemetry/deployment-environment";
import { enrichTelemetry } from "@workspace/core/telemetry/enrichment";
import { toHeaderRecord } from "@workspace/core/telemetry/otlp-headers";
import { userAttributes } from "@workspace/core/telemetry/user";
import { visitAttributes } from "@workspace/core/telemetry/visit";
import { Effect, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { Otlp, OtlpExporter, OtlpSerialization } from "effect/observability";
import { channel } from "expo-updates";
import { Platform } from "react-native";

import { EnvConfig } from "@/lib/layers/env";
import { navigation } from "@/lib/layers/navigation";
import { persistence } from "@/lib/layers/persistence";
import { visit } from "@/lib/layers/visit";
import { SERVICE_NAME, SERVICE_VERSION } from "@/shared/constants/global";

const devEndpoint = (): string =>
  Platform.OS === "android" ? "http://10.0.2.2:4318" : "http://127.0.0.1:4318";

const resolveEndpoint = (configured: Option.Option<string>) =>
  Option.orElse(configured, () =>
    __DEV__ ? Option.some(devEndpoint()) : Option.none()
  );

const OtlpLive = Layer.unwrap(
  Effect.gen(function* () {
    const maybeEndpoint = yield* EnvConfig.otelEndpoint;
    const maybeHeaders = yield* EnvConfig.otelHeaders;

    const endpoint = resolveEndpoint(maybeEndpoint);

    const headers = Option.match(maybeHeaders, {
      onNone: () => ({}),
      onSome: toHeaderRecord,
    });

    if (Option.isNone(endpoint)) {
      return OtlpExporter.layerFlusher;
    }

    return Otlp.layer({
      baseUrl: endpoint.value,
      headers,
      loggerMergeWithExisting: true,
      resource: {
        attributes: {
          "os.name": Platform.OS,
          ...deploymentEnvironmentAttributes({
            development: __DEV__,
            target: channel,
          }),
        },
        serviceName: SERVICE_NAME,
        serviceVersion: SERVICE_VERSION,
      },
    }).pipe(
      Layer.provide([OtlpSerialization.layerJson, FetchHttpClient.layer])
    );
  })
);

export const TelemetryLive = enrichTelemetry({
  attributes: [visitAttributes(visit), userAttributes(persistence)],
  parent: navigation.parent,
}).pipe(Layer.provideMerge(OtlpLive));
