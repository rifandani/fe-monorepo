import { fc, test } from "@fast-check/vitest";
import { HttpResponseError } from "@workspace/core/http/http-response-error";
import type { Tracer } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { appRuntime } from "@/lib/layers/runtime";
import { logger } from "@/utils/logger";

import { reportDefect } from "./report-defect";

const telemetry = vi.hoisted(() => ({
  spans: new Array<Tracer.NativeSpan>(),
}));

vi.mock("@/lib/layers/runtime", async () => {
  const {
    Layer,
    Logger,
    ManagedRuntime,
    Tracer: EffectTracer,
  } = await import("effect");

  const tracer = EffectTracer.make({
    span: (options) => {
      const span = new EffectTracer.NativeSpan(options);
      telemetry.spans.push(span);

      return span;
    },
  });

  return {
    // oxlint-disable-next-line effect-tests/no-manual-effect-runtime-in-tests -- the module under test runs its report on appRuntime, so its stand-in must be a runtime
    appRuntime: ManagedRuntime.make(
      Layer.merge(Layer.succeed(EffectTracer.Tracer, tracer), Logger.layer([]))
    ),
  };
});

beforeEach(() => {
  telemetry.spans.length = 0;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("reportDefect", () => {
  it("should send one failed span with the name and the cause", async () => {
    reportDefect("errorBoundary.onError", new TypeError("boom"));

    await vi.waitFor(() => {
      expect(reportedSpans()).toEqual([
        {
          name: "errorBoundary.onError",
          message: "boom",
          errorName: "TypeError",
        },
      ]);
    });
  });

  it("should send the extra fields with the cause", async () => {
    reportDefect("errorBoundary.onError", new Error("boom"), {
      componentStack: "at App",
    });

    await vi.waitFor(() => {
      expect(telemetry.spans[0]?.attributes.get("error.componentStack")).toBe(
        "at App"
      );
    });
  });

  it("should not send an Expected Failure", async () => {
    reportDefect("errorBoundary.onError", refusal());
    reportDefect("errorBoundary.onError", new Error("after the refusal"));

    await vi.waitFor(() => {
      expect(reportedSpans()).toEqual([
        expect.objectContaining({ message: "after the refusal" }),
      ]);
    });
  });

  it("should write a warning when telemetry cannot take the Defect", async () => {
    const unavailable = new Error("runtime is disposed");
    vi.spyOn(appRuntime, "runPromise").mockRejectedValueOnce(unavailable);
    const warning = Promise.withResolvers<unknown>();
    vi.spyOn(logger, "warn").mockImplementation((_message, cause) => {
      warning.resolve(cause);
    });

    reportDefect("errorBoundary.onError", new Error("boom"));

    await expect(warning.promise).resolves.toBe(unavailable);
  });

  test.prop([fc.anything({ withNullPrototype: true })])(
    "should never throw, whatever was thrown",
    (thrown) => {
      expect(() => {
        reportDefect("errorBoundary.onError", thrown);
      }).not.toThrow();
    }
  );
});

const reportedSpans = () =>
  telemetry.spans.map(({ attributes, name }) => ({
    name,
    message: attributes.get("error.message"),
    errorName: attributes.get("error.name"),
  }));

const refusal = () =>
  new HttpResponseError({
    data: { message: "Invalid credentials" },
    message: "Request failed with status code 401",
    method: "POST",
    status: 401,
    url: "https://api.test/auth/login",
  });
