import { setTimeout as sleep } from "node:timers/promises";

import { fc, test } from "@fast-check/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  deliverTelemetryInBackground,
  flushTelemetry,
} from "./telemetry-delivery";

type FlushOutcome = "die" | "succeed";

interface ExportersStub {
  flushCount: number;
  outcome: FlushOutcome;
}

const exporters = vi.hoisted(() => {
  const state: ExportersStub = {
    flushCount: 0,
    outcome: "succeed",
  };

  return state;
});

const appState = vi.hoisted(() => ({
  listeners: new Array<(state: string) => void>(),
}));

vi.mock("react-native", () => ({
  AppState: {
    addEventListener: (type: string, listener: (state: string) => void) => {
      if (type === "change") {
        appState.listeners.push(listener);
      }
    },
  },
}));

vi.mock("@/lib/layers/runtime", async () => {
  const { Effect, Layer, ManagedRuntime } = await import("effect");
  const { OtlpExporter } = await import("effect/observability");

  const flush = Effect.suspend(() => {
    exporters.flushCount += 1;

    return exporters.outcome === "die"
      ? Effect.die(new Error("export failed"))
      : Effect.void;
  });

  return {
    // oxlint-disable-next-line effect-tests/no-manual-effect-runtime-in-tests -- the module under test runs its flush on appRuntime, so its stand-in must be a runtime
    appRuntime: ManagedRuntime.make(
      Layer.succeed(OtlpExporter.Flusher, {
        flush,
        register: () => Effect.void,
      })
    ),
  };
});

beforeEach(() => {
  exporters.flushCount = 0;
  exporters.outcome = "succeed";
});

describe("deliverTelemetryInBackground", () => {
  it("should flush the exporters when the app goes to the background", async () => {
    deliverTelemetryInBackground();

    changeAppState(["background"]);

    await vi.waitFor(() => {
      expect(exporters.flushCount).toBe(1);
    });
  });

  it("should add its listener only one time", () => {
    deliverTelemetryInBackground();

    deliverTelemetryInBackground();

    expect(appState.listeners).toHaveLength(1);
  });

  test.prop([fc.array(fc.constantFrom("active", "inactive", "unknown"))])(
    "should never flush while the app does not go to the background",
    async (states) => {
      deliverTelemetryInBackground();
      exporters.flushCount = 0;

      changeAppState(states);
      await settle();

      expect(exporters.flushCount).toBe(0);
    }
  );
});

describe("flushTelemetry", () => {
  it("should resolve when an export dies, because there is nothing to retry", async () => {
    exporters.outcome = "die";

    const delivery = flushTelemetry();

    await expect(delivery).resolves.toBeUndefined();
  });
});

const changeAppState = (states: readonly string[]): void => {
  for (const state of states) {
    for (const listener of appState.listeners) {
      listener(state);
    }
  }
};

const settle = async (): Promise<void> => {
  await sleep(0);
};
