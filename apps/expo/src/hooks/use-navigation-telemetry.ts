import { Effect } from "effect";
import { usePathname, useSegments } from "expo-router";
import { useLayoutEffect } from "react";

import { navigation } from "@/lib/layers/navigation";
import { appRuntime } from "@/lib/layers/runtime";
import { watchRouteChanges } from "@/utils/navigation-telemetry";

const routeChanged = watchRouteChanges((routeTemplate) => {
  void appRuntime.runPromise(
    navigation.start(routeTemplate).pipe(Effect.andThen(navigation.settle))
  );
});

const useEffectBeforeScreenRequests = useLayoutEffect;

export const useNavigationTelemetry = (): void => {
  const pathname = usePathname();
  const segments = useSegments();

  useEffectBeforeScreenRequests(() => {
    routeChanged(pathname, segments);
  }, [pathname, segments]);
};
