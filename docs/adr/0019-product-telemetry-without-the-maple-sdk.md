# Product telemetry without the Maple SDK

> Superseded in part by [ADR-0020](./0020-the-spa-uses-the-maple-effect-sdk.md). The spa now uses the Maple Effect SDK, and its Maple session replaces the Visit. The Visit, `user.id` and `navigate` rules stay for expo, but `core` has no storage port and no lock port for the Visit, because only the spa used them. The `user.id` and `navigate` rules stay for the spa too.

Production apps send more than errors and request timings. They also send who used the app, in which visit, and on which screen. Maple gets this data from its own browser SDK and its own ingest endpoints, and its self-hosted binary shows it only for a hosted workspace. We send the same facts as plain OpenTelemetry attributes and spans, so they stay vendor-neutral ([ADR-0016](./0016-maple-is-the-telemetry-backend.md)) and an agent can read them with `maple query`.

**Visit** is defined in [`packages/core/GLOSSARY.md`](../../packages/core/GLOSSARY.md).

## Decisions

- **Each span and log carries the `session.id` of its Visit.** The attribute uses the OpenTelemetry name, but the domain term is Visit, because **Session** is the login Session.
- **A new Visit starts when the app opens, after 30 min idle, and at End Session.** In the spa, the app opens when a tab opens, and idle means no input. Each tab has its own Visit: a new tab and a duplicated tab each get a new Visit. A reload of a tab does not open the app, so the tab keeps its Visit. A Web Lock for each Visit tells a duplicated tab from a reload. In expo, each cold start opens the app, and idle means 30 min or more in the background. Thus one Visit never has two people in it.
- **The Visit rules are in `core`**, with a clock, a storage port and a lock port. Each Composition Root gives the platform adapters ([ADR-0006](./0006-core-owns-the-effect-seams.md)).
- **When a Session exists, spans and logs carry `user.id`: the opaque id of the Session, and nothing more.** The name, email and username never go to telemetry. Metrics do not get `user.id`, because one series for each person costs too much.
- **One `navigate <Route Template>` span for each route change**, with the requests of the route as its children. This shows which route is slow. It is not product analytics.
- **No product events and no `track()` API.** Business events are specific to each product, and a fork owns them (`product.md`, non-goal 5).

## Considered Options

- **`@maple-dev/browser` for sessions, replay and page views** — rejected. It ties the apps to one vendor, records session replays, and has no React Native version.
- **`maple.product_event.*` attributes on navigation spans** — rejected. Maple Local stores them, but no local command reads them, and they are specific to Maple.
- **Keep the Visit across End Session, and change only `user.id`** — rejected. Then the telemetry of one person shows in the Visit of another person.
- **Name, email or username on telemetry** — rejected. Each one is personal data that the opaque id does not need.

## Consequences

- `user.id` is personal data under laws such as GDPR and UU PDP. A fork that keeps it must state it in its privacy notice.
- The Maple sessions page needs the replay data of the Maple browser SDK, and the `maple events` command needs product events. This ADR rejects both, so the page and the command stay empty with the self-hosted binary and with Maple Cloud. The `maple users` command reads `user.id`, so it shows data only with Maple Cloud. With the self-hosted binary, `maple query` reads the Visit and `user.id` from the store.
- Alerting, uptime checks, anomaly detection and cost monitoring are Maple Cloud features. They are out of scope ([`.out-of-scope/maple-cloud-features.md`](../../.out-of-scope/maple-cloud-features.md)).
