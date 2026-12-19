import { routeTemplateOfSegments } from "@workspace/core/telemetry/route-template";
import type { RouteTemplate } from "@workspace/core/telemetry/route-template";

export const watchRouteChanges = (
  navigate: (routeTemplate: RouteTemplate) => void
) => {
  let lastPathname: string | undefined;

  return (pathname: string, segments: readonly string[]): void => {
    if (pathname === lastPathname) {
      return;
    }

    lastPathname = pathname;
    navigate(routeTemplateOfSegments(segments));
  };
};
