import { routeTemplateOfSegments } from "@workspace/core/telemetry/navigation";

export interface NavigationHandlers {
  readonly start: (routeTemplate: string) => void;
  readonly settle: () => void;
}

export const watchRouteChanges = (handlers: NavigationHandlers) => {
  let lastPathname: string | undefined;

  return (pathname: string, segments: readonly string[]): void => {
    if (pathname === lastPathname) {
      return;
    }

    lastPathname = pathname;
    handlers.start(routeTemplateOfSegments(segments));
    handlers.settle();
  };
};
