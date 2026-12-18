import { describe, expect, it } from "vitest";

import { watchRouteChanges } from "./navigation-telemetry";

const recordingNavigate = () => {
  const calls: string[] = [];

  return {
    calls,
    navigate: (routeTemplate: string) => {
      calls.push(routeTemplate);
    },
  };
};

describe("watchRouteChanges", () => {
  it("should navigate with the Route Template for each screen change", () => {
    const { calls, navigate } = recordingNavigate();
    const routeChanged = watchRouteChanges(navigate);

    routeChanged("/", ["(tabs)"]);
    routeChanged("/profile", ["(tabs)", "profile"]);
    routeChanged("/users/1", ["users", "[id]"]);
    routeChanged("/users/2", ["users", "[id]"]);

    expect(calls).toEqual(["/", "/profile", "/users/{id}", "/users/{id}"]);
  });

  it("should not navigate when the screen stays the same", () => {
    const { calls, navigate } = recordingNavigate();
    const routeChanged = watchRouteChanges(navigate);

    routeChanged("/profile", ["(tabs)", "profile"]);
    routeChanged("/profile", ["(tabs)", "profile"]);

    expect(calls).toEqual(["/profile"]);
  });
});
