import {
  Context,
  Effect,
  Layer,
  Logger,
  Option,
  References,
  Tracer,
} from "effect";

export type TelemetryAttributes = Readonly<Record<string, string>>;

export type TelemetryAttributeSource = () => TelemetryAttributes;

export interface TelemetryEnrichment {
  readonly attributes: readonly TelemetryAttributeSource[];
  readonly logAttributes?: readonly TelemetryAttributeSource[];
  readonly parent?: () => Option.Option<Tracer.AnySpan>;
}

const readAttributes = (
  sources: readonly TelemetryAttributeSource[]
): TelemetryAttributes =>
  Object.fromEntries(sources.flatMap((source) => Object.entries(source())));

const enrichTracer = (
  base: Tracer.Tracer,
  enrichment: TelemetryEnrichment
): Tracer.Tracer =>
  Tracer.make({
    span: (options) => {
      const span = base.span(
        options.root || Option.isSome(options.parent) || !enrichment.parent
          ? options
          : { ...options, parent: enrichment.parent() }
      );

      for (const [key, value] of Object.entries(
        readAttributes(enrichment.attributes)
      )) {
        span.attribute(key, value);
      }

      return span;
    },
    context: base.context,
  });

const enrichLogger = <Message, Output>(
  base: Logger.Logger<Message, Output>,
  enrichment: TelemetryEnrichment
): Logger.Logger<Message, Output> =>
  Logger.make((options) => {
    const { fiber } = options;
    const previous = fiber.context;

    fiber.setContext(
      Context.add(previous, References.CurrentLogAnnotations, {
        ...readAttributes([
          ...enrichment.attributes,
          ...(enrichment.logAttributes ?? []),
        ]),
        ...fiber.getRef(References.CurrentLogAnnotations),
      })
    );

    try {
      return base.log(options);
    } finally {
      fiber.setContext(previous);
    }
  });

export const enrichTelemetry = (enrichment: TelemetryEnrichment) =>
  Layer.effectContext(
    Effect.gen(function* () {
      const tracer = yield* Effect.tracer;
      const loggers = yield* Logger.CurrentLoggers;

      return Context.make(Tracer.Tracer, enrichTracer(tracer, enrichment)).pipe(
        Context.add(
          Logger.CurrentLoggers,
          new Set(
            [...loggers].map((logger) => enrichLogger(logger, enrichment))
          )
        )
      );
    })
  );
