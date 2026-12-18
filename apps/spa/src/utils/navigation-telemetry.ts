import type { AnyRouter } from "@tanstack/react-router";
import { routeTemplateOfRouteId } from "@workspace/core/telemetry/navigation";

export interface NavigationRouter {
  readonly subscribe: AnyRouter["subscribe"];
  readonly getMatchedRoutes: (
    pathname: string
  ) => readonly [unknown, unknown, { readonly id: string } | undefined];
}

export interface NavigationHandlers {
  readonly start: (routeTemplate: string) => void;
  readonly settle: () => void;
}

const unmatchedRouteTemplate = "/{unmatched}";

export const watchNavigation = (
  router: NavigationRouter,
  handlers: NavigationHandlers
): void => {
  router.subscribe("onBeforeNavigate", ({ pathChanged, toLocation }) => {
    if (!pathChanged) {
      return;
    }

    const { 2: route } = router.getMatchedRoutes(toLocation.pathname);

    handlers.start(
      route === undefined
        ? unmatchedRouteTemplate
        : routeTemplateOfRouteId(route.id)
    );
  });

  router.subscribe("onResolved", () => {
    handlers.settle();
  });
};
