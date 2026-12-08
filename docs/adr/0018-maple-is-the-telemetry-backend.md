# Maple is the Telemetry Backend

> Recorded on 2026-12-08, because the local Grafana LGTM stack (Grafana, Loki, Tempo, Prometheus in Docker) was too complex for what this template needs, Expo had no exporter, and the spa exported no logs. Extends [ADR-0013](./0013-browser-telemetry-delivery.md).

**Maple** is the Telemetry Backend of both apps. In development, it is the `maple` binary on the computer of the developer (Maple Local). In production, it is the same binary on a server that we run (self-hosted). The apps send plain OTLP over HTTP, so a change to another backend changes only env values.

## Vocabulary

**Telemetry Backend** and **Telemetry Delivery** are defined in `packages/core/GLOSSARY.md`.

## Decisions

- **Maple Local replaces Grafana LGTM.** `brew install Makisuo/tap/maple`, then `bun maple:start` (`MAPLE_TELEMETRY=off maple start --offline -d`). It is one process with an embedded ClickHouse store in `~/.maple/data`. It listens only on `127.0.0.1:4318` (OTLP over HTTP, the dashboard and the query API). `MAPLE_TELEMETRY=off` stops the CLI from sending its own usage data, and `--offline` serves the dashboard from the binary.
- **Production is the self-hosted binary, not Maple Cloud.** The binary runs with `maple start --host 0.0.0.0 --advertise-host <host> --offline -d`, with `MAPLE_LOCAL_INGEST_KEY` (protects OTLP ingest) and `MAPLE_LOCAL_ACCESS_TOKEN` (protects the dashboard, the query API and raw SQL), behind a TLS reverse proxy. `docs/observability.md` gives the steps.
- **The apps use vendor-neutral OTLP, not the Maple SDK.** The spa keeps `@effect/opentelemetry` `WebSdk` with the OpenTelemetry browser exporters. Expo uses the OTLP exporters that are in Effect (`effect/observability/Otlp`, JSON over `FetchHttpClient`), so React Native needs no OpenTelemetry SDK.
- **Each app exports the three signals.** The spa adds a `BatchLogRecordProcessor` to `bufferedExporters`, so Telemetry Delivery also sends logs. Expo exports traces, metrics (also the Golden Signals) and logs, and keeps the console logger.
- **A Defect writes a span and an Error log.** `recordException` (`@workspace/core/telemetry/defect`) records one failed span and one Error log in that span. Both apps use it, so `maple logs --severity ERROR` finds each Defect, with its trace. Expected Failures stay out of telemetry (ADR-0014).
- **Each app has two env values.** `*_OTEL_EXPORTER_OTLP_ENDPOINT` and the optional `*_OTEL_EXPORTER_OTLP_HEADERS` (the OpenTelemetry format, for example `Authorization=Bearer%20<ingest key>`). The prefix is `VITE_` for the spa and `EXPO_PUBLIC_` for Expo. `otlpHeadersSchema` rejects a value that is not `key=value` pairs.
- **The client headers carry only the ingest key, never the access token.** The env values go into the client bundle, so everyone can read them. The ingest key can only write telemetry. The access token reads all telemetry and runs raw SQL. No code check can tell the two values apart, so this rule is a review finding.
- **Expo finds the backend in development.** When `EXPO_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT` is not set and `__DEV__` is true, Expo sends to `http://127.0.0.1:4318` on iOS and to `http://10.0.2.2:4318` on Android (the host loopback seen from the emulator). A build that is not a dev build and has no endpoint exports nothing. A physical device in development needs an endpoint that it can reach.
- **Expo delivers telemetry when the app goes to the background.** `apps/expo/src/utils/telemetry-delivery.ts` owns one `AppState` listener. On `background`, it runs `OtlpExporter.Flusher.flush` with a timeout of 5 seconds. Like the spa, a flush never rejects and is best effort.
- **Agents query Maple with its CLI.** The self-hosted binary has no MCP server (only Maple Cloud has one). The `maple` CLI prints JSON (`maple traces`, `maple logs`, `maple metrics`, `maple diagnose`, `maple query`). It reads the local server, or a remote one when `MAPLE_LOCAL_URL` and the access token are in the shell env of the agent.

## Considered Options

- **Keep Grafana LGTM** — rejected. Four services and a Docker volume for each, and a separate query language for each signal. An agent could not query it without more tools.
- **`@maple-dev/effect-sdk` (`MapleFlush`)** — rejected. It replaces the Telemetry Delivery of ADR-0013 with its own flush on unload, adds session replay, and ties the code to one vendor.
- **The OpenTelemetry JS SDK in React Native** — rejected. It needs polyfills, and React Native is not a supported platform. Effect already has OTLP exporters that use only `fetch`.
- **Maple Cloud in production** — rejected. It costs money each month. It is the only option with an MCP server, alerting and multi-user access. A fork that wants these changes only the env values.
- **The full self-hosted Maple platform (Cloudflare Workers, Postgres, ClickHouse)** — rejected. It has more parts to run than LGTM, and its docs say that it has no dashboards, PromQL or alerting yet.
- **A check that rejects a Maple Cloud private key (`maple_sk_`)** — rejected. A self-hosted ingest key and access token have no prefix, so the check protects only a path that we do not use.

## Consequences

- `docker/` and `bun compose:up` are gone. `bun maple:start` and `bun maple:stop` replace them.
- Maple is source-available (FSL-1.1, Apache 2.0 two years after each release). Self-hosting it for our own apps is permitted. Selling it as a service that competes with Maple is not.
- The self-hosted binary has no alerting and no multi-user access. A team that needs them moves to Maple Cloud or to another backend, and changes only env values.
- `otlp-headers.unit.test.ts`, `defect.unit.test.ts` and `apps/expo/src/utils/telemetry-delivery.unit.test.ts` prove the header format, the Defect span and log, and the Expo delivery.
