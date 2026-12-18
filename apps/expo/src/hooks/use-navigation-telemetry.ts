import { usePathname, useSegments } from "expo-router";
import { useEffect } from "react";

import { navigation } from "@/lib/layers/navigation";
import { appRuntime } from "@/lib/layers/runtime";
import { watchRouteChanges } from "@/utils/navigation-telemetry";

const routeChanged = watchRouteChanges({
  settle: () => appRuntime.runFork(navigation.settle),
  start: (routeTemplate) => appRuntime.runFork(navigation.start(routeTemplate)),
});

export const useNavigationTelemetry = (): void => {
  const pathname = usePathname();
  const segments = useSegments();

  useEffect(() => {
    routeChanged(pathname, segments);
  }, [pathname, segments]);
};
