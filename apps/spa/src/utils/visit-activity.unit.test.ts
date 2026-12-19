import { describe, expect, it } from "vitest";

import { watchVisitInput } from "./visit-activity";

const recordingVisit = () => {
  const calls: string[] = [];

  return {
    calls,
    visit: {
      input: () => {
        calls.push("input");
      },
    },
  };
};

describe("watchVisitInput", () => {
  it.each(["pointerdown", "keydown", "wheel", "touchstart"])(
    "should count a %s event as input to the Visit",
    (type) => {
      const target = new EventTarget();
      const { calls, visit } = recordingVisit();
      watchVisitInput(target, visit);

      target.dispatchEvent(new Event(type));

      expect(calls).toEqual(["input"]);
    }
  );

  it("should not count an event that is not user input", () => {
    const target = new EventTarget();
    const { calls, visit } = recordingVisit();
    watchVisitInput(target, visit);

    target.dispatchEvent(new Event("visibilitychange"));
    target.dispatchEvent(new Event("pointermove"));

    expect(calls).toEqual([]);
  });
});
