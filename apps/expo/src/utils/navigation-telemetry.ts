import { routeTemplateOfSegments } from "@workspace/core/telemetry/navigation";

export const watchRouteChanges = (
  navigate: (routeTemplate: string) => void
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
