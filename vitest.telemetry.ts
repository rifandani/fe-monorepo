import { Context, Logger, Option, Predicate, References, Tracer } from "effect";
import type { LogLevel } from "effect";

export const recordingTracer = () => {
  const spans: Tracer.NativeSpan[] = [];

  const tracer = Tracer.make({
    span: (options) => {
      const span = new Tracer.NativeSpan(options);
      spans.push(span);

      return span;
    },
  });

  return { spans, tracer };
};

export interface RecordedLog {
  readonly annotations: Readonly<Record<string, unknown>>;
  readonly level: LogLevel.LogLevel;
  readonly message: unknown;
  readonly spanName: string | undefined;
}

export const recordingLogger = () => {
  const logs: RecordedLog[] = [];

  const logger = Logger.make((options) => {
    const span = Option.getOrUndefined(
      Context.getOption(options.fiber.context, Tracer.ParentSpan)
    );

    logs.push({
      annotations: {
        ...options.fiber.getRef(References.CurrentLogAnnotations),
      },
      level: options.logLevel,
      message: options.message,
      spanName: Predicate.isTagged(span, "Span") ? span.name : undefined,
    });
  });

  return { layer: Logger.layer([logger]), logger, logs };
};

export const silentLogs = Logger.layer([]);
