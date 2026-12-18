import { describe, expect, it } from "vitest";

import { watchRouteChanges } from "./navigation-telemetry";

const recordingHandlers = () => {
  const calls: string[] = [];

  return {
    calls,
    handlers: {
      settle: () => {
        calls.push("settle");
      },
      start: (routeTemplate: string) => {
        calls.push(`start ${routeTemplate}`);
      },
    },
  };
};

describe("watchRouteChanges", () => {
  it("should start and settle a navigate span with the Route Template for each screen change", () => {
    const { calls, handlers } = recordingHandlers();
    const routeChanged = watchRouteChanges(handlers);

    routeChanged("/", ["(tabs)"]);
    routeChanged("/profile", ["(tabs)", "profile"]);
    routeChanged("/users/1", ["users", "[id]"]);
    routeChanged("/users/2", ["users", "[id]"]);

    expect(calls).toEqual([
      "start /",
      "settle",
      "start /profile",
      "settle",
      "start /users/{id}",
      "settle",
      "start /users/{id}",
      "settle",
    ]);
  });

  it("should not start a navigate span when the screen stays the same", () => {
    const { calls, handlers } = recordingHandlers();
    const routeChanged = watchRouteChanges(handlers);

    routeChanged("/profile", ["(tabs)", "profile"]);
    routeChanged("/profile", ["(tabs)", "profile"]);

    expect(calls).toEqual(["start /profile", "settle"]);
  });
});
