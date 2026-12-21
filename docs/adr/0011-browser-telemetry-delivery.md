# Browser telemetry delivery

> Superseded in part by [ADR-0020](./0020-the-spa-uses-the-maple-effect-sdk.md). The Maple Effect SDK now does the Telemetry Delivery of the spa and records its Web Vitals. The spa has no page-hide listeners, no Flush Hooks and no `bufferedExporters`. The "Request metrics" section stays.

The spa keeps spans, metrics and logs in memory and sends them in batches. A span for an error just before the page closed stayed in memory and was lost. A created span is not a delivered span. Thus the spa flushes all buffered exporters when the page hides.

**Telemetry Delivery** is defined in [`packages/core/GLOSSARY.md`](../../packages/core/GLOSSARY.md). A **Flush Hook** was a function that recorded the last values of a module before the exporters sent them.

## Decisions

- **One module owns the page-hide listeners** (`apps/spa/src/utils/telemetry-delivery.ts`). No other module adds listeners to deliver telemetry. A module that must record a value before the page hides (for example the latest CLS and INP) registers a Flush Hook.
- **`visibilitychange` to `hidden` is the main signal, and `pagehide` is the backup.** On mobile, the browser can stop a hidden page and not send `pagehide`.
- **Flush Hooks run before the exporters flush**, so their values are in the same export.
- **A failure does not stop a flush, and a flush never rejects.** The page is closing, so there is nothing to retry.
- **`telemetry.ts` exports one list, `bufferedExporters`.** A new exporter that keeps data in memory goes in this list, and no other module changes.

The flush is best effort. The browser can stop the page before it completes.

## Request metrics

`Http` records the **Golden Signals** (defined in `packages/core/GLOSSARY.md`) of each request, so spa and expo get them from the same layer.

- **Two instruments,** following the OpenTelemetry HTTP client conventions: a request counter and a duration histogram. The attributes are the method, the **Route Template**, the status code, and an `error.type` for a failure.
- **The Route Template comes from the URL.** `Http` replaces id segments (numbers and UUIDs). A full URL would make one metric series for each id, and can contain query values. Thus an endpoint must not put free text in its path.
- **The metrics measure what the caller sees.** A request that gets a 401, a refresh and a replay is one request with the status of the replay. Failed, timed-out and cancelled requests are recorded too.

## Considered Options

- **Flush spans from `web-vitals.ts`** — rejected. Two modules with hide listeners can flush in an order that sends a metric before its hook records it.
- **`SimpleSpanProcessor`** — rejected. It sends one request for each span during the whole session, to fix a problem that occurs only when the page hides.
- **A Route Template that each caller gives** — rejected for now. All current ids are numbers. Open this again when an id is not a number or a UUID.
- **Record each request on the wire, also the 401 before a replay** — rejected. The caller sees one request.
- **`Metric.timer`** — rejected. It adds an attribute and 35 buckets that the browser must export.
