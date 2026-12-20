# The spa uses the Maple Effect SDK

[ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md) sent the Visit, `user.id` and route changes as plain OpenTelemetry, so the Maple sessions page stayed empty and there was no session replay. The spa now sends its telemetry through the client entry of the Maple Effect SDK (`@maple-dev/effect-sdk/client`). It is an Effect layer, so the spa keeps one tracer, and it gives Maple sessions, session replay and user attribution. Expo keeps the plain OpenTelemetry work of [ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md), because the SDK has no sessions and no replay in React Native. This ADR supersedes the spa parts of [ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md), and it changes the first decision of [ADR-0016](./0016-maple-is-the-telemetry-backend.md) for the spa.

**Visit** and **Session** are defined in [`packages/core/GLOSSARY.md`](../../packages/core/GLOSSARY.md).

## Decisions

- **The spa uses `Maple.layer` from `@maple-dev/effect-sdk/client` in place of its own OTLP layer.** `Maple.layer` gives an Effect layer for traces, logs and metrics, so Effect spans stay the only spans. It sends on an interval, when the tab is hidden or closes, and when the layer is released (SDK `packages/effect-sdk/README.md`, "Client"). Thus it also does the Telemetry Delivery of the spa ([ADR-0011](./0011-browser-telemetry-delivery.md)).
- **In the spa, the Maple session replaces the Visit.** The SDK adds `session.id` to each span and keeps the session of a tab in `sessionStorage`. It starts a new session after 30 min with no activity (SDK README, "Session replay & sessions"). The Visit and its rules in `core` stay for expo.
- **Session replay is on, with `maskAllInputs` on.** The SDK records rrweb replays by default and masks inputs by default. The spa sets `maskAllInputs: true` explicitly, so a change of the SDK default does not show what people type. The replay engine loads in a separate chunk (~360 kB) only when a session records.
- **`identify` sends only the opaque id of the Session.** Never the name, email or username, though `identify` accepts them. At End Session, the spa calls `clearIdentity`. Thus the rule of [ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md) for `user.id` does not change.
- **No product events.** The SDK has `track()`, but the template does not call it. Business events are specific to each product, and a fork owns them (`product.md`, non-goal 5).
- **Web Vitals need `MapleFlush.make` with `webVitals: true`.** `Maple.layer` sets `webVitals: false` and `captureGlobalErrors: false` (SDK `packages/effect-sdk/src/client/layer.ts`). `MapleFlush.make` runs the same engine and gives the same Effect layer (`telemetry.layer`), but its `webVitals` option is `false` by default and it registers global error handlers by default (SDK `packages/effect-sdk/src/client/flushable.ts`). The spa implementation (#279) selects the preset. It must keep one tracer and one owner of the global error handlers.

## Considered Options

- **`@maple-dev/browser`** — rejected. It starts its own OpenTelemetry browser tracer, which instruments `fetch` and `XMLHttpRequest` (SDK `packages/browser/README.md`). Next to the Effect tracer, each request then gives two spans, unless its `fetch` spans are off.
- **The Effect SDK in expo too** — rejected for now. In React Native, the SDK skips sessions, replay and the automatic `session.id`, and it does not send `track` events (SDK README, "React Native"). The expo telemetry is tested live, so a change there costs more than it gives.
- **Keep the plain OpenTelemetry Visit in the spa ([ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md))** — we did this, and dropped it. The Maple sessions page and replay need the session rows and replay data of a Maple SDK.

## Consequences

- **The Maple sessions UI, replay playback, `maple users` and `maple events` need Maple Cloud.** The local Maple binary accepts and stores the session rows and replay chunks (`/v1/sessionReplays/meta`, `/v1/sessionReplays/blob`, `/v1/sessionEvents`), but it has no sessions page. Locally, `maple query` reads `session.id` and `user.id` from the store.
- **End Session does not start a new Maple session.** After `clearIdentity`, the session continues (SDK README), and the SDK has no public call that starts a new one. [ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md) started a new Visit at End Session, so that one Visit never had two people in it. In the spa, the spans after End Session have no `user.id`, but they can have the same `session.id` as the spans before it.
- **A duplicated tab can share the session of the first tab.** The browser copies `sessionStorage` to a duplicated tab, and the SDK has no Web Lock for its session. The spa Visit used a Web Lock to tell a duplicated tab from a reload.
- **The spa and expo send different session ids.** The spa `session.id` is the Maple session. The expo `session.id` is the Visit. A query that groups by `session.id` must not compare the two apps.
- **The spa depends on one vendor SDK.** The data is still OTLP, but a move to another backend now changes the spa code, not only env values ([ADR-0016](./0016-maple-is-the-telemetry-backend.md)).
- **Replays are personal data** under laws such as GDPR and UU PDP, also with masked inputs. A fork that keeps replay must state it in its privacy notice. A fork can turn it off with `replay: { enabled: false }`.
