import { Effect } from "effect";
import { OtlpExporter } from "effect/observability";

import { appRuntime } from "@/lib/layers/runtime";

const sendPending = Effect.gen(function* () {
  const flusher = yield* OtlpExporter.Flusher;

  yield* flusher.flush;
});

export const flushTelemetry = async (): Promise<void> => {
  await appRuntime.runPromise(sendPending);
};
