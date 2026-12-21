import { describe, expect, it } from "vitest";

import { watchVisitAppState } from "./visit-activity";

type AppStateStatus = "active" | "background" | "inactive";

const fakeAppState = (currentState: AppStateStatus) => {
  const listeners: ((state: AppStateStatus) => void)[] = [];

  return {
    appState: {
      currentState,
      addEventListener: (
        _type: "change",
        listener: (state: AppStateStatus) => void
      ) => {
        listeners.push(listener);

        return {};
      },
    },
    change: (state: AppStateStatus) => {
      for (const listener of listeners) {
        listener(state);
      }
    },
  };
};

const recordingVisit = () => {
  const calls: string[] = [];

  return {
    calls,
    visit: {
      background: () => {
        calls.push("background");
      },
      foreground: () => {
        calls.push("foreground");
      },
    },
  };
};

describe("watchVisitAppState", () => {
  it("should put the Visit in the foreground when the app opens active", () => {
    const { appState } = fakeAppState("active");
    const { calls, visit } = recordingVisit();

    watchVisitAppState(appState, visit);

    expect(calls).toEqual(["foreground"]);
  });

  it("should not put the Visit in the foreground when the app opens in the background", () => {
    const { appState } = fakeAppState("background");
    const { calls, visit } = recordingVisit();

    watchVisitAppState(appState, visit);

    expect(calls).toEqual([]);
  });

  it("should follow the app between the background and the foreground", () => {
    const { appState, change } = fakeAppState("active");
    const { calls, visit } = recordingVisit();
    watchVisitAppState(appState, visit);

    change("inactive");
    change("background");
    change("active");

    expect(calls).toEqual(["foreground", "background", "foreground"]);
  });
});
