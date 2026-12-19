import type { QueryClient } from "@tanstack/react-query";
import type { RouteTemplate } from "@workspace/core/telemetry/route-template";
import { Clock, Duration, Effect, Exit, Option } from "effect";
import type { Tracer } from "effect";

const quietWindow = Duration.millis(100);

const loadLimitMillis = Duration.toMillis(Duration.seconds(10));

export interface NavigationOptions {
  readonly busy: () => boolean;
}

export const queryClientBusy =
  (queryClient: Pick<QueryClient, "isFetching" | "isMutating">) => () =>
    queryClient.isFetching() + queryClient.isMutating() > 0;

export interface Navigation {
  readonly start: (routeTemplate: RouteTemplate) => Effect.Effect<void>;
  readonly settle: Effect.Effect<void>;
  readonly parent: () => Option.Option<Tracer.AnySpan>;
}

export const makeNavigation = (options: NavigationOptions): Navigation => {
  let open: Tracer.Span | undefined;

  const endOpen = (span: Tracer.Span, exit: Exit.Exit<void>) =>
    Effect.gen(function* () {
      const now = yield* Clock.currentTimeNanos;

      if (open === span) {
        open = undefined;
        span.end(now, exit);
      }
    });

  const start = (routeTemplate: RouteTemplate) =>
    Effect.gen(function* () {
      if (open !== undefined) {
        yield* endOpen(open, Exit.interrupt());
      }

      open = yield* Effect.makeSpan(`navigate ${routeTemplate}`, {
        root: true,
      });
    });

  const settle = Effect.gen(function* () {
    const span = open;

    if (span === undefined) {
      return;
    }

    const deadline = (yield* Clock.currentTimeMillis) + loadLimitMillis;
    const isOpen = () => open === span;

    while (isOpen()) {
      yield* Effect.sleep(quietWindow);

      if (!options.busy() || (yield* Clock.currentTimeMillis) >= deadline) {
        yield* endOpen(span, Exit.void);
      }
    }
  });

  return {
    parent: () => Option.fromUndefinedOr(open),
    settle,
    start,
  };
};
