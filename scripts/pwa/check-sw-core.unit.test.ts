import { describe, expect, it } from "vitest";

import { checkServiceWorker } from "./check-sw-core.ts";

const noErrors = {
  workerErrors: [],
  pageErrors: [],
  failedRequests: [],
  registrationError: null,
  workerStatus: null,
};

describe("checkServiceWorker", () => {
  it("should pass when the service worker becomes active", () => {
    expect(
      checkServiceWorker({
        ...noErrors,
        active: true,
        waitedMs: 1200,
        workerStatus: "activated",
      })
    ).toEqual({
      ok: true,
      message: "check:sw: the service worker became active in 1200 ms",
    });
  });

  it("should give the errors of the worker, not of the page, when the worker reports an error", () => {
    expect(
      checkServiceWorker({
        active: false,
        waitedMs: 30_000,
        workerStatus: "redundant",
        registrationError:
          "TypeError: Failed to register a ServiceWorker: ServiceWorker script evaluation failed",
        workerErrors: [
          "Uncaught Error: boom (http://127.0.0.1:4173/sw.js:1:7)",
          "Uncaught Error: boom (http://127.0.0.1:4173/sw.js:1:7)",
        ],
        pageErrors: ["Failed to load resource: 404"],
        failedRequests: [
          "404 GET http://127.0.0.1:4173/pwa-64x64.png (service worker)",
        ],
      })
    ).toEqual({
      ok: false,
      message: [
        "check:sw: the service worker did not become active in 30000 ms (last status: redundant)",
        "Registration error:",
        "  TypeError: Failed to register a ServiceWorker: ServiceWorker script evaluation failed",
        "Service worker errors:",
        "  Uncaught Error: boom (http://127.0.0.1:4173/sw.js:1:7)",
        "Failed requests:",
        "  404 GET http://127.0.0.1:4173/pwa-64x64.png (service worker)",
      ].join("\n"),
    });
  });

  it("should give the errors of the page when the worker reports no error", () => {
    expect(
      checkServiceWorker({
        ...noErrors,
        active: false,
        waitedMs: 30_000,
        pageErrors: [
          "TypeError: register is not a function",
          "TypeError: register is not a function",
        ],
      })
    ).toEqual({
      ok: false,
      message: [
        "check:sw: the service worker did not become active in 30000 ms (last status: no worker)",
        "Page errors:",
        "  TypeError: register is not a function",
      ].join("\n"),
    });
  });

  it("should tell that the browser reported no error when the worker does not become active", () => {
    expect(
      checkServiceWorker({ ...noErrors, active: false, waitedMs: 30_000 })
    ).toEqual({
      ok: false,
      message: [
        "check:sw: the service worker did not become active in 30000 ms (last status: no worker)",
        "The browser reported no error. Make sure that the app registers /sw.js in the production build.",
      ].join("\n"),
    });
  });
});
