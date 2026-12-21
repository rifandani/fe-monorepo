import { Maple } from "@maple-dev/effect-sdk/client";
import type { MapleClientConfig } from "@maple-dev/effect-sdk/client";
import { enrichTelemetry } from "@workspace/core/telemetry/enrichment";
import type { TelemetryEnrichment } from "@workspace/core/telemetry/enrichment";
import { Layer } from "effect";

export interface MapleTelemetryOptions {
  readonly maple: MapleClientConfig;
  readonly logAttributes: TelemetryEnrichment["attributes"];
  readonly parent: NonNullable<TelemetryEnrichment["parent"]>;
}

export const makeMapleTelemetry = ({
  maple,
  logAttributes,
  parent,
}: MapleTelemetryOptions) =>
  enrichTelemetry({ attributes: [], logAttributes, parent }).pipe(
    Layer.provideMerge(Maple.layer(maple))
  );
