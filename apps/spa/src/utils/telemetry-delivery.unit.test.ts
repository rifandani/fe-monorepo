import { fc, test } from "@fast-check/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "./telemetry-delivery";

const exporters = vi.hoisted(() => ({
  flushed: new Array<string>(),
  flush: async () => {},
}));

vi.mock("@/lib/layers/runtime", () => ({
  appRuntime: {
    runPromise: async () => {
      exporters.flushed.push("telemetry");
      await exporters.flush();
    },
  },
}));

type HideEvent = "pagehide" | "visibilitychange";

const listeners: Record<HideEvent, EventListener[]> = {
  pagehide: [],
  visibilitychange: [],
};

const capture = (
  type: string,
  listener: EventListenerOrEventListenerObject
) => {
  if (type === "pagehide" || type === "visibilitychange") {
    listeners[type].push(
      "handleEvent" in listener
        ? (event) => {
            listener.handleEvent(event);
          }
        : listener
    );
  }
};

interface DocumentStub {
  addEventListener: typeof capture;
  visibilityState: DocumentVisibilityState;
}

const documentStub: DocumentStub = {
  addEventListener: capture,
  visibilityState: "visible",
};

const fire = (type: HideEvent) => {
  for (const listener of listeners[type]) {
    listener(new Event(type));
  }
};

const hide = () => {
  documentStub.visibilityState = "hidden";
  fire("visibilitychange");
};

const show = () => {
  documentStub.visibilityState = "visible";
  fire("visibilitychange");
};

beforeEach(() => {
  exporters.flushed = [];
  exporters.flush = async () => {};

  listeners.pagehide.length = 0;
  listeners.visibilitychange.length = 0;
  documentStub.visibilityState = "visible";
  vi.stubGlobal("document", documentStub);
  vi.stubGlobal("addEventListener", capture);
  vi.resetModules();
});

const loadWithHook = async () => {
  const delivery = await import("./telemetry-delivery");
  delivery.onBeforeTelemetryFlush(() => {
    exporters.flushed.push("hook");
  });
  delivery.deliverTelemetryOnHide();

  return delivery;
};

describe("deliverTelemetryOnHide", () => {
  it("should run the flush hooks when the page becomes hidden, and leave the send to the Maple layer", async () => {
    await loadWithHook();

    hide();

    expect(exporters.flushed).toEqual(["hook"]);
  });

  it("should run the flush hooks on pagehide", async () => {
    await loadWithHook();

    fire("pagehide");

    expect(exporters.flushed).toEqual(["hook"]);
  });

  it("should not run the flush hooks while the page stays visible", async () => {
    await loadWithHook();

    show();

    expect(exporters.flushed).toEqual([]);
  });

  it("should add its listeners only once", async () => {
    const { deliverTelemetryOnHide } = await import("./telemetry-delivery");

    deliverTelemetryOnHide();
    deliverTelemetryOnHide();

    expect(listeners.visibilitychange).toHaveLength(1);
    expect(listeners.pagehide).toHaveLength(1);
  });
});

describe("flushTelemetry", () => {
  it("should run the flush hooks before it sends the telemetry", async () => {
    const { flushTelemetry } = await loadWithHook();

    await expect(flushTelemetry()).resolves.toBeUndefined();
    expect(exporters.flushed).toEqual(["hook", "telemetry"]);
  });

  it("should still send the telemetry when a flush hook throws", async () => {
    const { flushTelemetry, onBeforeTelemetryFlush } =
      await import("./telemetry-delivery");

    onBeforeTelemetryFlush(() => {
      throw new Error("config missing");
    });

    await expect(flushTelemetry()).resolves.toBeUndefined();
    expect(exporters.flushed).toEqual(["telemetry"]);
  });

  test.prop([fc.boolean()])(
    "should never reject, whether the send fails or not",
    async (fails) => {
      const { flushTelemetry } = await import("./telemetry-delivery");
      exporters.flush = async () => {
        if (fails) {
          await Promise.reject(new Error("offline"));
        }
      };

      await expect(flushTelemetry()).resolves.toBeUndefined();
    }
  );
});
