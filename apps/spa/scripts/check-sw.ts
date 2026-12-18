import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { chromium } from "playwright";
import type { Page, Request } from "playwright";
import { preview } from "vite";

import { checkServiceWorker } from "../../../scripts/pwa/check-sw-core.ts";

const WAIT_FOR_ACTIVE_MS = 30_000;
const SERVICE_WORKER_URL = "/sw.js";

const spaRoot = path.resolve(import.meta.dirname, "..");

if (!existsSync(path.join(spaRoot, "dist", "sw.js"))) {
  console.error(
    "check:sw: apps/spa/dist/sw.js does not exist. Run `bun spa build` first."
  );
  process.exit(1);
}

const server = await preview({
  root: spaRoot,
  logLevel: "warn",
  preview: { host: "127.0.0.1", port: 4173, strictPort: false, open: false },
});

const appUrl = server.resolvedUrls?.local[0];

if (appUrl === undefined) {
  console.error("check:sw: vite preview did not give a local URL.");
  await server.close();
  process.exit(1);
}

const appOrigin = new URL(appUrl).origin;

const describeRequest = (request: Request): string =>
  `${request.method()} ${request.url()}${request.serviceWorker() === null ? "" : " (service worker)"}`;

const isAppRequest = (request: Request): boolean =>
  new URL(request.url()).origin === appOrigin;

const waitForActiveWorker = async (page: Page): Promise<boolean> =>
  await page.evaluate(async (timeoutMs) => {
    const { promise, resolve } = Promise.withResolvers<boolean>();

    AbortSignal.timeout(timeoutMs).addEventListener("abort", () => {
      resolve(false);
    });

    const resolveWhenActivated = async (): Promise<void> => {
      const { active } = await navigator.serviceWorker.ready;

      if (active?.state === "activated") {
        resolve(true);

        return;
      }

      active?.addEventListener("statechange", () => {
        if (active.state === "activated") {
          resolve(true);
        }
      });
    };

    void resolveWhenActivated();

    return await promise;
  }, WAIT_FOR_ACTIVE_MS);

const registerAgain = async (page: Page): Promise<string | null> =>
  await page.evaluate(async (url) => {
    try {
      await navigator.serviceWorker.register(url, { scope: "/" });

      return null;
    } catch (error) {
      return String(error);
    }
  }, SERVICE_WORKER_URL);

const runCheck = async (): Promise<void> => {
  const workerErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  let workerStatus: string | null = null;

  const browser = await chromium.launch();

  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);

    cdp.on("ServiceWorker.workerErrorReported", ({ errorMessage }) => {
      workerErrors.push(
        `${errorMessage.errorMessage} (${errorMessage.sourceURL}:${String(errorMessage.lineNumber)}:${String(errorMessage.columnNumber)})`
      );
    });
    cdp.on("ServiceWorker.workerVersionUpdated", ({ versions }) => {
      for (const version of versions) {
        if (version.scriptURL.endsWith(SERVICE_WORKER_URL)) {
          workerStatus = version.status;
        }
      }
    });
    await cdp.send("ServiceWorker.enable");

    context.on("serviceworker", (worker) => {
      worker.on("console", (message) => {
        if (message.type() === "error") {
          workerErrors.push(message.text());
        }
      });
    });
    context.on("console", (message) => {
      if (message.type() === "error") {
        pageErrors.push(message.text());
      }
    });
    context.on("weberror", (webError) => {
      pageErrors.push(String(webError.error()));
    });
    context.on("requestfailed", (request) => {
      if (isAppRequest(request)) {
        failedRequests.push(
          `${describeRequest(request)}: ${request.failure()?.errorText ?? "failed"}`
        );
      }
    });
    context.on("response", (response) => {
      if (response.status() >= 400 && isAppRequest(response.request())) {
        failedRequests.push(
          `${String(response.status())} ${describeRequest(response.request())}`
        );
      }
    });

    const startedAt = performance.now();

    await page.goto(appUrl);

    const active = await waitForActiveWorker(page);
    const waitedMs = Math.round(performance.now() - startedAt);
    const registrationError = active ? null : await registerAgain(page);

    const verdict = checkServiceWorker({
      active,
      waitedMs,
      workerStatus,
      registrationError,
      workerErrors,
      pageErrors,
      failedRequests,
    });

    if (verdict.ok) {
      console.log(verdict.message);
    } else {
      console.error(verdict.message);
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
};

try {
  await runCheck();
} finally {
  await server.close();
}
