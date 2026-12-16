# Observability

The spa exports traces, metrics and logs over OTLP. Setup, queries and production: [docs/observability.md](../../../docs/observability.md).

- `@/lib/layers/telemetry` sets up the exporters. `bufferedExporters` lists each exporter that keeps data in memory.
- `@/utils/telemetry-delivery` sends the spans, metrics and logs when the page hides ([ADR-0011](../../../docs/adr/0011-browser-telemetry-delivery.md)).
- Report a Defect with `reportDefect` from `@/utils/report-defect`. It writes a failed span and an Error log, and drops an Expected Failure ([ADR-0012](../../../docs/adr/0012-expected-failures-and-defects.md)).
- `Effect.log*` goes to OTLP. Console logs use the logger from `packages/core`; an oxlint rule (`no-console`) rejects a direct `console` call.
