# The spa uses the Maple Effect SDK

[ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md) sent the Visit, `user.id` and route changes as plain OpenTelemetry, so the Maple sessions page stayed empty and there was no session replay. The spa now sends its telemetry through the client entry of the Maple Effect SDK (`@maple-dev/effect-sdk/client`). It is an Effect layer, so the spa keeps one tracer, and it gives Maple sessions, session replay and user attribution. Expo keeps the plain OpenTelemetry work of [ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md), because the SDK has no sessions and no replay in React Native. This ADR supersedes the spa parts of [ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md), and it changes the first decision of [ADR-0016](./0016-maple-is-the-telemetry-backend.md) for the spa.

**Visit** and **Session** are defined in [`packages/core/GLOSSARY.md`](../../packages/core/GLOSSARY.md).

## Decisions

- **The spa uses `MapleFlush.make` from `@maple-dev/effect-sdk/client` in place of its own OTLP layer.** It gives an Effect layer for traces, logs and metrics (`telemetry.layer`), so Effect spans stay the only spans. It sends on an interval, when the tab is hidden or closes, and when the layer is released (SDK `packages/effect-sdk/README.md`, "Client"). Thus it does the Telemetry Delivery of the spa, and it supersedes the delivery decisions of [ADR-0011](./0011-browser-telemetry-delivery.md).
- **In the spa, the Maple session replaces the Visit.** The SDK adds `session.id` to each span and keeps the session of a tab in `sessionStorage`. It starts a new session after 30 min with no activity (SDK README, "Session replay & sessions"). The Visit and its rules in `core` stay for expo.
- **Session replay is on, with `maskAllInputs` on.** The SDK records rrweb replays by default and masks inputs by default. The spa sets `maskAllInputs: true` explicitly, so a change of the SDK default does not show what people type. The replay engine loads in a separate chunk (~360 kB) only when a session records.
- **`identify` sends only the opaque id of the Session.** Never the name, email or username, though `identify` accepts them. At End Session, the spa calls `clearIdentity`. Thus the rule of [ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md) for `user.id` does not change.
- **End Session starts a new Maple session**, so that one session, with its replay, never has two people in it. The SDK has no public call for this. The spa sets the stored session to expired and signals an input, and the SDK then does its normal change of session after idle time: it closes the old session with its person, and starts a new one. `clearIdentity` comes after this change.
- **No product events.** The SDK has `track()`, but the template does not call it. Business events are specific to each product, and a fork owns them (`product.md`, non-goal 5).
- **The SDK records Web Vitals and uncaught errors** (`webVitals: true`, `captureGlobalErrors: true`). The SDK sends each Web Vital as a `browser.web_vital` log event, and each uncaught error or unhandled rejection of the page as a failed span. The spa has no code of its own for either. `reportDefect` still reports the errors that React, the router and a mutation catch ([ADR-0012](./0012-expected-failures-and-defects.md)). An unhandled rejection goes to telemetry also when its cause is an Expected Failure, because no code handled it.

## Considered Options

- **`@maple-dev/browser`** — rejected. It starts its own OpenTelemetry browser tracer, which instruments `fetch` and `XMLHttpRequest` (SDK `packages/browser/README.md`). Next to the Effect tracer, each request then gives two spans, unless its `fetch` spans are off.
- **The Effect SDK in expo too** — rejected for now. In React Native, the SDK skips sessions, replay and the automatic `session.id`, and it does not send `track` events (SDK README, "React Native"). The expo telemetry is tested live, so a change there costs more than it gives.
- **`Maple.layer`** — rejected. It runs the same engine, but it sets `webVitals: false` and `captureGlobalErrors: false`, and gives no option to change them (SDK `packages/effect-sdk/src/client/layer.ts`).
- **Keep the same Maple session after End Session** — rejected. The SDK reads the identity when it sends the session row, so a second person in the same tab got the row and the replay of the first person.
- **A new Maple session through the consent gate** (`setConsent(false)`, then `setConsent(true)`) — rejected. It drops the events that are not sent yet, deletes the visitor id, and stops all metrics until the page loads again.
- **Keep the plain OpenTelemetry Visit in the spa ([ADR-0019](./0019-product-telemetry-without-the-maple-sdk.md))** — we did this, and dropped it. The Maple sessions page and replay need the session rows and replay data of a Maple SDK.

## Consequences

- **Replay playback, `maple users` and `maple events` need Maple Cloud.** The local Maple binary accepts and stores the session rows and replay chunks (`/v1/sessionReplays/meta`, `/v1/sessionReplays/blob`, `/v1/sessionEvents`), and shows the sessions with their event transcript, but it has no replay player. Locally, `maple query` reads `session.id` and `user.id` from the store.
- **The spa changes a private record of the SDK.** `renewMapleSession` reads and writes `maple.session` in `sessionStorage`. If a new SDK version changes this record, End Session no longer starts a new Maple session. A Route Test then fails.
- **A duplicated tab gets its own Maple session.** The SDK keeps a lease for the session of each tab in `localStorage`. If the browser blocks `localStorage`, the duplicated tab shares the session of the first tab.
- **The spa and expo send different session ids.** The spa `session.id` is the Maple session. The expo `session.id` is the Visit. A query that groups by `session.id` must not compare the two apps.
- **The spa depends on one vendor SDK.** The data is still OTLP, but a move to another backend now changes the spa code, not only env values ([ADR-0016](./0016-maple-is-the-telemetry-backend.md)).
- **Replays are personal data** under laws such as GDPR and UU PDP, also with masked inputs. A fork that keeps replay must state it in its privacy notice. A fork can turn it off with `replay: { enabled: false }`.
