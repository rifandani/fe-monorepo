import { MapleFlush } from "@maple-dev/effect-sdk/client";
import type { MapleClientFlushableConfig } from "@maple-dev/effect-sdk/client";
import { enrichTelemetry } from "@workspace/core/telemetry/enrichment";
import type { TelemetryEnrichment } from "@workspace/core/telemetry/enrichment";
import { Effect, Function, Layer } from "effect";
import { OtlpExporter } from "effect/observability";

export interface MapleTelemetryOptions {
  readonly maple: MapleClientFlushableConfig;
  readonly logAttributes: TelemetryEnrichment["attributes"];
  readonly parent: NonNullable<TelemetryEnrichment["parent"]>;
}

const mapleLayer = (config: MapleClientFlushableConfig) =>
  Layer.unwrap(
    Effect.acquireRelease(
      Effect.sync(() => MapleFlush.make(config)),
      (telemetry) =>
        Effect.promise(async () => {
          await telemetry.dispose();
        })
    ).pipe(
      Effect.map((telemetry) =>
        Layer.merge(
          telemetry.layer,
          Layer.succeed(OtlpExporter.Flusher, {
            flush: Effect.promise(async () => {
              await telemetry.flush();
            }),
            register: Function.constant(Effect.void),
          })
        )
      )
    )
  );

export const makeMapleTelemetry = ({
  maple,
  logAttributes,
  parent,
}: MapleTelemetryOptions) =>
  enrichTelemetry({ attributes: [], logAttributes, parent }).pipe(
    Layer.provideMerge(mapleLayer(maple))
  );
