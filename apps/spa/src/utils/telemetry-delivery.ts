import { Effect } from "effect";
import { OtlpExporter } from "effect/observability";
import { once } from "radashi";

import { appRuntime } from "@/lib/layers/runtime";

type FlushHook = () => void;

const flushHooks = new Set<FlushHook>();

const ignoreFailure = (): void => undefined;

const runHook = (hook: FlushHook): void => {
  try {
    hook();
  } catch {
    ignoreFailure();
  }
};

const runFlushHooks = (): void => {
  for (const hook of flushHooks) {
    runHook(hook);
  }
};

export const onBeforeTelemetryFlush = (hook: FlushHook): void => {
  flushHooks.add(hook);
};

const sendPending = Effect.gen(function* () {
  const flusher = yield* OtlpExporter.Flusher;

  yield* flusher.flush;
});

export const flushTelemetry = async (): Promise<void> => {
  runFlushHooks();

  await appRuntime.runPromise(sendPending).catch(ignoreFailure);
};

const runHooksIfHidden = (): void => {
  if (document.visibilityState === "hidden") {
    runFlushHooks();
  }
};

export const deliverTelemetryOnHide = once((): void => {
  document.addEventListener("visibilitychange", runHooksIfHidden, {
    capture: true,
  });
  globalThis.addEventListener("pagehide", runFlushHooks, { capture: true });
});
