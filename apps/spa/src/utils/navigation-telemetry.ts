import type { AnyRouter } from "@tanstack/react-router";
import {
  routeTemplateOfRouteId,
  unmatchedRouteTemplate,
} from "@workspace/core/telemetry/route-template";
import type { RouteTemplate } from "@workspace/core/telemetry/route-template";

interface MatchedRoute {
  readonly id: string;
}

type MatchedRoutes = readonly [
  matchedRoutes: unknown,
  rawParams: unknown,
  foundRoute: MatchedRoute | undefined,
];

export interface NavigationRouter {
  readonly subscribe: AnyRouter["subscribe"];
  readonly getMatchedRoutes: (pathname: string) => MatchedRoutes;
}

export interface NavigationHandlers {
  readonly start: (routeTemplate: RouteTemplate) => void;
  readonly settle: () => void;
}

const routeTemplateOf = (matchedRoutes: MatchedRoutes): RouteTemplate => {
  const foundRoute: MatchedRoute | undefined = matchedRoutes[2];

  return foundRoute === undefined
    ? unmatchedRouteTemplate
    : routeTemplateOfRouteId(foundRoute.id);
};

export const watchNavigation = (
  router: NavigationRouter,
  handlers: NavigationHandlers
): void => {
  let startedPathname: string | undefined;

  router.subscribe("onBeforeNavigate", ({ toLocation }) => {
    if (toLocation.pathname === startedPathname) {
      return;
    }

    startedPathname = toLocation.pathname;
    handlers.start(
      routeTemplateOf(router.getMatchedRoutes(toLocation.pathname))
    );
  });

  router.subscribe("onResolved", () => {
    handlers.settle();
  });
};
