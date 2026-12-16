import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";

import { flushTelemetry } from "@/utils/telemetry-delivery";

import { worker } from "./support/network";
import { renderRoute } from "./support/render-route";

const registrationFailure = "seeded registration failure";

vi.mock("virtual:pwa-register/react", async () => {
  const { useEffect } = await import("react");

  return {
    useRegisterSW: ({
      onRegisterError,
    }: {
      onRegisterError: (cause: unknown) => void;
    }) => {
      useEffect(() => {
        onRegisterError(new TypeError(registrationFailure));
      }, [onRegisterError]);

      return {
        needRefresh: [false, vi.fn()],
        offlineReady: [false, vi.fn()],
        updateServiceWorker: vi.fn(),
      };
    },
  };
});

describe("service worker registration", () => {
  test("a registration failure goes to telemetry as a Defect", async () => {
    const exportedTraces = captureTraces();

    await renderRoute("/login");

    await expect
      .poll(async () => {
        await flushTelemetry();

        return exportedTraces.join("\n");
      })
      .toContain(registrationFailure);
  });
});

const captureTraces = () => {
  const bodies: string[] = [];

  worker.use(
    http.post("/v1/traces", async ({ request }) => {
      bodies.push(await request.text());

      return new HttpResponse(null, { status: 200 });
    })
  );

  return bodies;
};
