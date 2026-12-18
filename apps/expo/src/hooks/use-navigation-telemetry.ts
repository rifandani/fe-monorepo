import { Effect } from "effect";
import { usePathname, useSegments } from "expo-router";
import { useEffect } from "react";

import { navigation } from "@/lib/layers/navigation";
import { appRuntime } from "@/lib/layers/runtime";
import { watchRouteChanges } from "@/utils/navigation-telemetry";

const routeChanged = watchRouteChanges((routeTemplate) => {
  void appRuntime.runPromise(
    navigation.start(routeTemplate).pipe(Effect.andThen(navigation.settle))
  );
});

export const useNavigationTelemetry = (): void => {
  const pathname = usePathname();
  const segments = useSegments();

  useEffect(() => {
    routeChanged(pathname, segments);
  }, [pathname, segments]);
};
