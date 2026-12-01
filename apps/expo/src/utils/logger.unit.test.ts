import { describe, expect, it, vi } from "vitest";

import { logger } from "./logger";

const { mockCreateLogger, mockLoggerInstance } = vi.hoisted(() => {
  const loggerInstance = {
    debug: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  };

  const createLogger = vi.fn(() => loggerInstance);

  return { mockCreateLogger: createLogger, mockLoggerInstance: loggerInstance };
});

vi.mock("react-native-logs", () => ({
  logger: {
    createLogger: mockCreateLogger,
  },
}));

describe("logger", () => {
  it("should be the logger that react-native-logs creates", () => {
    expect(logger).toBe(mockLoggerInstance);
  });

  it("should forward each level to the created logger", () => {
    logger.debug("Signed in");
    logger.info("Signed in");
    logger.warn("Signed in");
    logger.error("Signed in");

    for (const method of [
      mockLoggerInstance.debug,
      mockLoggerInstance.info,
      mockLoggerInstance.warn,
      mockLoggerInstance.error,
    ]) {
      expect(method).toHaveBeenCalledWith("Signed in");
    }
  });
});
