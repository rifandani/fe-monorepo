import type { Visit } from "@workspace/core/telemetry/visit";

const inputEvents = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

export const watchVisitInput = (
  target: Pick<EventTarget, "addEventListener">,
  visit: Pick<Visit, "input">
): void => {
  for (const type of inputEvents) {
    target.addEventListener(
      type,
      () => {
        visit.input();
      },
      { capture: true, passive: true }
    );
  }
};
