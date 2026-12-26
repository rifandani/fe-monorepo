import { useAtomValue } from "@effect/atom-react";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { createRouter } from "@tanstack/react-router";
import { failureMessage, toFailure } from "@workspace/core/http/failure";
import { logger } from "@workspace/core/utils/logger";

import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { navigation } from "@/lib/layers/navigation";
import { persistence } from "@/lib/layers/persistence";
import { appRuntime } from "@/lib/layers/runtime";
import { useTranslation } from "@/providers/i18n/context";
import { queryClient } from "@/providers/query/client";
import { TRACER_ROUTER_ON_ERROR } from "@/shared/constants/global";
import { watchNavigation } from "@/utils/navigation-telemetry";
import { reportDefect } from "@/utils/report-defect";

import { routeTree } from "../../routeTree.gen";
import { sessionGate } from "./session-gate";

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const PendingRoute = () => (
  <div className="flex items-center justify-center">
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      height="5em"
      className="text-primary"
    >
      <use href="#svg-spinners--3-dots-fade" />
    </svg>
  </div>
);

const ErrorRoute = ({ reset, error, info }: ErrorComponentProps) => {
  const { t } = useTranslation();

  logger.error("[ErrorRoute]: Error", { error, info });

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-4 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        {failureMessage(toFailure(error), t)}
      </h1>
      <Button onPress={reset}>{t("tryAgain")}</Button>
    </main>
  );
};

const NotFoundRoute = () => {
  const user = useAtomValue(persistence.sessionAtom);
  const { t } = useTranslation();

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-4 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{t("notFound")}</h1>
      <Link
        className="text-primary-subtle-foreground underline"
        href={user ? "/" : "/login"}
      >
        {t("backTo", {
          target: user ? "Home" : "Login",
        })}
      </Link>
    </main>
  );
};

export const router = createRouter({
  routeTree,
  defaultOnCatch: (error, errorInfo) => {
    reportDefect(TRACER_ROUTER_ON_ERROR, error, {
      componentStack: errorInfo.componentStack,
    });
  },
  defaultNotFoundComponent: NotFoundRoute,
  defaultPendingComponent: PendingRoute,
  defaultErrorComponent: ErrorRoute,
  context: {
    queryClient,
  },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
});

sessionGate.watch(router);

watchNavigation(router, {
  settle: () => {
    void appRuntime.runPromise(navigation.settle);
  },
  start: (routeTemplate) => {
    void appRuntime.runPromise(navigation.start(routeTemplate));
  },
});
