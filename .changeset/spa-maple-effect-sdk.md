---
"@workspace/core": minor
"@workspace/expo": minor
"@workspace/spa": minor
---

The spa sends its telemetry through the Maple Effect SDK, with sessions, session replay (inputs masked), user attribution by opaque id, Web Vitals and uncaught errors. `VITE_MAPLE_INGEST_KEY` (a public `maple_pk_` key) replaces `VITE_OTEL_EXPORTER_OTLP_HEADERS`. Both apps now send request span names, `user.id`, `session.id` and one `navigate` span for each route change. The telemetry of a preview build now has the environment `preview`, not `production`.
