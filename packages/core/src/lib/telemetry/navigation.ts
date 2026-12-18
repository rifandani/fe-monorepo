import { Clock, Duration, Effect, Exit, Option } from "effect";
import type { Tracer } from "effect";

const toTemplate = (segments: readonly string[]) => `/${segments.join("/")}`;

const isGroup = (segment: string) => /^\(.*\)$/u.test(segment);

const tanstackSegment = (segment: string): readonly string[] => {
  if (
    segment === "" ||
    segment === "__root__" ||
    segment.startsWith("_") ||
    isGroup(segment)
  ) {
    return [];
  }

  if (segment === "$") {
    return ["{splat}"];
  }

  const braced = /\{-?\$(?<name>[^}]+)\}/u.exec(segment)?.groups?.name;

  if (braced !== undefined) {
    return [`{${braced}}`];
  }

  return [segment.startsWith("$") ? `{${segment.slice(1)}}` : segment];
};

export const routeTemplateOfRouteId = (routeId: string): string =>
  toTemplate(routeId.split("/").flatMap(tanstackSegment));

const expoSegment = (segment: string): readonly string[] => {
  if (segment === "index" || isGroup(segment)) {
    return [];
  }

  const param = /^\[(?:\.\.\.)?(?<name>[^\]]+)\]$/u.exec(segment)?.groups?.name;

  return [param === undefined ? segment : `{${param}}`];
};

export const routeTemplateOfSegments = (segments: readonly string[]): string =>
  toTemplate(segments.flatMap(expoSegment));

const quietWindow = Duration.millis(100);

const loadLimitMillis = Duration.toMillis(Duration.seconds(10));

export interface NavigationOptions {
  readonly busy: () => boolean;
}

export interface Navigation {
  readonly start: (routeTemplate: string) => Effect.Effect<void>;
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

  const start = (routeTemplate: string) =>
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
