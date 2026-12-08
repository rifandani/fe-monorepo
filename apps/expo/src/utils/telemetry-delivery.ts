import { Effect } from "effect";
import { OtlpExporter } from "effect/observability";
import { once } from "radashi";
import { AppState } from "react-native";
import type { AppStateStatus } from "react-native";

import { appRuntime } from "@/lib/layers/runtime";

const flushTimeout = "5 seconds";

const flushExporters = OtlpExporter.Flusher.use(
  (flusher) => flusher.flush
).pipe(Effect.timeoutOption(flushTimeout), Effect.asVoid);

const ignoreFailure = (): void => undefined;

export const flushTelemetry = async (): Promise<void> => {
  await appRuntime.runPromise(flushExporters).catch(ignoreFailure);
};

const flushInBackground = (state: AppStateStatus): void => {
  if (state === "background") {
    void flushTelemetry();
  }
};

export const deliverTelemetryInBackground = once((): void => {
  AppState.addEventListener("change", flushInBackground);
});
