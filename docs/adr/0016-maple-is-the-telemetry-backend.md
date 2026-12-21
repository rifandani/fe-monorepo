# Maple is the Telemetry Backend

**Maple** is the Telemetry Backend of both apps. In development, it is the `maple` binary on the developer's computer (`bun maple:start`). In production, it is the same binary on a server that we run. It replaces a local Grafana LGTM stack, which had four services in Docker and a different query language for each signal, so an agent could not query it without more tools. Expo sends plain OTLP over HTTP, so for expo a change to another backend changes only env values. The spa sends OTLP through the Maple Effect SDK ([ADR-0011](./0011-the-spa-uses-the-maple-effect-sdk.md)). The steps are in [`docs/observability.md`](../observability.md).

**Telemetry Backend** and **Telemetry Delivery** are defined in [`packages/core/GLOSSARY.md`](../../packages/core/GLOSSARY.md).

## Decisions

- **Expo sends vendor-neutral OTLP, not the Maple SDK.** Expo uses the OTLP exporters in Effect (JSON over `fetch`), so React Native needs no OpenTelemetry SDK. The spa sends OTLP through the Maple Effect SDK, for Maple sessions and session replay ([ADR-0011](./0011-the-spa-uses-the-maple-effect-sdk.md)).
- **Each app exports traces, metrics and logs.**
- **A Defect writes one failed span and one Error log in it** (`recordException`). Thus `maple logs --severity ERROR` finds each Defect with its trace. Expected Failures stay out of telemetry ([ADR-0012](./0012-expected-failures-and-defects.md)).
- **The client OTLP headers carry only the ingest key, never the access token.** The env values go into the client bundle, so everyone can read them. The ingest key can only write. The access token reads all telemetry and runs raw SQL. The spa accepts only a value that starts with `maple_pk_` (`mapleIngestKeySchema`, [ADR-0011](./0011-the-spa-uses-the-maple-effect-sdk.md)). No check can tell the two apart in the expo headers, so there this is a review finding.
- **Expo delivers telemetry when the app goes to the background,** with a 5 s timeout. The flush never rejects and is best effort.
- **In development, Expo finds the local backend** when no endpoint is set (`127.0.0.1` on iOS, `10.0.2.2` on the Android emulator). A build that is not a dev build and has no endpoint exports nothing.
- **Agents query Maple with its CLI,** which prints JSON. The self-hosted binary has no MCP server.

### What both apps send

- **Each span and log carries `session.id`.** In the spa, it is the id of the Maple session ([ADR-0011](./0011-the-spa-uses-the-maple-effect-sdk.md)). In expo, it is the id of the Visit. A new Visit starts at each cold start, after 30 min or more in the background, and at End Session, so one Visit never has two people in it.
- **When a Session exists, spans and logs carry `user.id`: the opaque id of the Session, and nothing more.** The name, email and username never go to telemetry. Metrics do not get `user.id`, because one series for each person costs too much.
- **One `navigate <Route Template>` span for each route change**, with the requests of the route as its children. This shows which route is slow. It is not product analytics.
- **No product events.** Business events are specific to each product, and a fork owns them (`product.md`, non-goal 5).
- **`Http` records the Golden Signals of each request** in two instruments, a request counter and a duration histogram. The attributes are the method, the **Route Template**, the status code, and an `error.type` for a failure. They measure what the caller sees: a request that gets a 401, a refresh and a replay is one request with the status of the replay.
- **The Route Template of a request comes from its URL.** `Http` replaces id segments (numbers and UUIDs). A full URL would make one metric series for each id, and can contain query values. Thus an endpoint must not put free text in its path.

## Considered Options

- **`@maple-dev/effect-sdk`** — rejected for expo, because it has no sessions and no replay in React Native. The spa uses it ([ADR-0011](./0011-the-spa-uses-the-maple-effect-sdk.md)).
- **The OpenTelemetry JS SDK in React Native** — rejected. It needs polyfills, and React Native is not a supported platform.
- **Maple Cloud in production** — rejected. It costs money each month. It is the only option with an MCP server, alerting and multi-user access. A fork that needs these changes only env values.
- **A Route Template that each caller gives** — rejected for now. All current ids are numbers. Open this again when an id is not a number or a UUID.
- **`Metric.timer`** — rejected. It adds an attribute and 35 buckets that the app must export.
- **Keep the Visit across End Session, and change only `user.id`** — rejected. Then the telemetry of one person shows in the Visit of another person.
- **The full self-hosted Maple platform** — rejected. It has more parts than LGTM, and no dashboards or alerting yet.

## Consequences

- Maple is source-available (FSL-1.1, Apache 2.0 two years after each release). We can self-host it for our own apps. We cannot sell it as a competing service.
- The self-hosted binary has no alerting and no multi-user access.
- `user.id` is personal data under laws such as GDPR and UU PDP. A fork that keeps it must state it in its privacy notice.
