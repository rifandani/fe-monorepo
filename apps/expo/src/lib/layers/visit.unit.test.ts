import { describe, expect, it, vi } from "vitest";

import { visit as firstStartVisit } from "./visit";

const coldStart = async () => {
  vi.resetModules();
  const { visit } = await import("./visit");

  return visit.id();
};

describe("visit", () => {
  it("should start a new Visit at a cold start, also within 30 min of the last Visit", async () => {
    const lastVisitId = firstStartVisit.id();

    await expect(coldStart()).resolves.not.toBe(lastVisitId);
  });
});
