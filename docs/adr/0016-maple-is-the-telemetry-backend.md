# Maple is the Telemetry Backend

**Maple** is the Telemetry Backend of both apps. In development, it is the `maple` binary on the developer's computer (`bun maple:start`). In production, it is the same binary on a server that we run. It replaces a local Grafana LGTM stack, which had four services in Docker and a different query language for each signal, so an agent could not query it without more tools. Expo sends plain OTLP over HTTP, so for expo a change to another backend changes only env values. The spa sends OTLP through the Maple Effect SDK ([ADR-0020](./0020-the-spa-uses-the-maple-effect-sdk.md)). The steps are in [`docs/observability.md`](../observability.md).

**Telemetry Backend** and **Telemetry Delivery** are defined in [`packages/core/GLOSSARY.md`](../../packages/core/GLOSSARY.md).

## Decisions

- **Expo sends vendor-neutral OTLP, not the Maple SDK.** Expo uses the OTLP exporters in Effect (JSON over `fetch`), so React Native needs no OpenTelemetry SDK. The spa sends OTLP through the Maple Effect SDK, for Maple sessions and session replay ([ADR-0020](./0020-the-spa-uses-the-maple-effect-sdk.md)).
- **Each app exports traces, metrics and logs.**
- **A Defect writes one failed span and one Error log in it** (`recordException`). Thus `maple logs --severity ERROR` finds each Defect with its trace. Expected Failures stay out of telemetry ([ADR-0012](./0012-expected-failures-and-defects.md)).
- **The client OTLP headers carry only the ingest key, never the access token.** The env values go into the client bundle, so everyone can read them. The ingest key can only write. The access token reads all telemetry and runs raw SQL. The spa accepts only a value that starts with `maple_pk_` (`mapleIngestKeySchema`, [ADR-0020](./0020-the-spa-uses-the-maple-effect-sdk.md)). No check can tell the two apart in the expo headers, so there this is a review finding.
- **Expo delivers telemetry when the app goes to the background,** with a 5 s timeout. As in the spa ([ADR-0011](./0011-browser-telemetry-delivery.md)), the flush never rejects and is best effort.
- **In development, Expo finds the local backend** when no endpoint is set (`127.0.0.1` on iOS, `10.0.2.2` on the Android emulator). A build that is not a dev build and has no endpoint exports nothing.
- **Agents query Maple with its CLI,** which prints JSON. The self-hosted binary has no MCP server.
- **In expo, Visits, people and route changes go out as plain OpenTelemetry attributes and spans** ([ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md)). In the spa, the Maple session replaces the Visit ([ADR-0020](./0020-the-spa-uses-the-maple-effect-sdk.md)).

## Considered Options

- **`@maple-dev/effect-sdk`** — rejected at first, because it replaces our Telemetry Delivery, adds session replay, and ties the code to one vendor. The spa now uses it, for Maple sessions and session replay ([ADR-0020](./0020-the-spa-uses-the-maple-effect-sdk.md)).
- **The OpenTelemetry JS SDK in React Native** — rejected. It needs polyfills, and React Native is not a supported platform.
- **Maple Cloud in production** — rejected. It costs money each month. It is the only option with an MCP server, alerting and multi-user access. A fork that needs these changes only env values.
- **The full self-hosted Maple platform** — rejected. It has more parts than LGTM, and no dashboards or alerting yet.

## Consequences

- Maple is source-available (FSL-1.1, Apache 2.0 two years after each release). We can self-host it for our own apps. We cannot sell it as a competing service.
- The self-hosted binary has no alerting and no multi-user access.
