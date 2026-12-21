import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { watchNavigation } from "./navigation-telemetry";

const makeRouter = (slowLoader: Promise<unknown> = Promise.resolve()) => {
  const rootRoute = createRootRoute();

  const routeTree = rootRoute.addChildren([
    createRoute({ getParentRoute: () => rootRoute, path: "/" }),
    createRoute({ getParentRoute: () => rootRoute, path: "/login" }),
    createRoute({
      beforeLoad: () => {
        throw redirect({ to: "/login" });
      },
      getParentRoute: () => rootRoute,
      path: "/private",
    }),
    createRoute({ getParentRoute: () => rootRoute, path: "/users/$id" }),
    createRoute({
      getParentRoute: () => rootRoute,
      loader: async () => {
        await slowLoader;
      },
      path: "/reports/$id",
    }),
  ]);

  return createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    isServer: false,
    routeTree,
  });
};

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

const go = async (router: ReturnType<typeof makeRouter>, path: string) => {
  router.history.push(path);
  await router.load();
};

describe("watchNavigation", () => {
  it("should start a navigate span with the Route Template for each route change, and settle it when the route resolves", async () => {
    const router = makeRouter();
    const { calls, handlers } = recordingHandlers();
    watchNavigation(router, handlers);

    await router.load();
    await go(router, "/users/1");
    await go(router, "/users/2");

    expect(calls).toEqual([
      "start /",
      "settle",
      "start /users/{id}",
      "settle",
      "start /users/{id}",
      "settle",
    ]);
  });

  it("should not start a navigate span when the route stays the same or a link preloads", async () => {
    const router = makeRouter();
    const { calls, handlers } = recordingHandlers();
    watchNavigation(router, handlers);

    await router.load();
    await router.invalidate();
    await router.preloadRoute({ to: "/login" });
    await go(router, "/?tab=a");

    expect(calls.filter((call) => call.startsWith("start"))).toEqual([
      "start /",
    ]);
  });

  it("should not start a second navigate span when the page changes only the hash before the route resolves", async () => {
    const loader = Promise.withResolvers<undefined>();
    const router = makeRouter(loader.promise);
    const { calls, handlers } = recordingHandlers();
    watchNavigation(router, handlers);

    await router.load();
    const firstLoad = router.navigate({ href: "/reports/1" });
    const hashChange = router.navigate({ href: "/reports/1#section" });
    loader.resolve(undefined);
    await Promise.all([firstLoad, hashChange]);

    expect(calls.filter((call) => call.startsWith("start"))).toEqual([
      "start /",
      "start /reports/{id}",
    ]);
  });

  it("should start a new navigate span at a redirect, before the first route resolves", async () => {
    const router = makeRouter();
    const { calls, handlers } = recordingHandlers();
    watchNavigation(router, handlers);

    await router.load();
    await go(router, "/private");

    expect(calls.slice(2)).toEqual([
      "start /private",
      "start /login",
      "settle",
    ]);
  });

  it("should name a path that matches no route with one template", async () => {
    const router = makeRouter();
    const { calls, handlers } = recordingHandlers();
    watchNavigation(router, handlers);

    await router.load();
    await go(router, "/nope/1");
    await go(router, "/nope/2");

    expect(calls.filter((call) => call.startsWith("start"))).toEqual([
      "start /",
      "start /{unmatched}",
      "start /{unmatched}",
    ]);
  });
});
