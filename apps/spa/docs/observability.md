# Observability

The spa sends traces, metrics, logs, Maple sessions and session replays through the Maple Effect SDK ([ADR-0020](../../../docs/adr/0020-the-spa-uses-the-maple-effect-sdk.md)). Setup, queries and production: [docs/observability.md](../../../docs/observability.md).

- `@/lib/layers/telemetry` gives the config of the SDK from the Composition Root, and connects `identify` and `clearIdentity` to the Session. `@/lib/layers/maple-telemetry` puts the `navigate` parent and the log attributes (`session.id`, `user.id`) over the SDK layer.
- The SDK sends on an interval and when the page hides. It also records Web Vitals, uncaught errors and unhandled rejections. Do not add a second handler for them.
- Report a Defect with `reportDefect` from `@/utils/report-defect`. It writes a failed span and an Error log, and drops an Expected Failure ([ADR-0012](../../../docs/adr/0012-expected-failures-and-defects.md)).
- `Effect.log*` goes to Maple. Console logs use the logger from `packages/core`; an oxlint rule (`no-console`) rejects a direct `console` call.
- An element that shows data of the Session must have the class `rr-mask`, so the session replay does not record its text.
