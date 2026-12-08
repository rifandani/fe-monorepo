---
"@workspace/core": minor
"@workspace/expo": minor
"@workspace/spa": minor
---

Use Maple as the Telemetry Backend in place of the Grafana LGTM stack. Run it locally with `bun maple:start`, and self-host the same binary in production. The spa now also exports logs, Expo exports traces, metrics and logs through the OTLP exporters of Effect, and each Defect writes a failed span and an Error log. Both apps take an optional `*_OTEL_EXPORTER_OTLP_HEADERS` for the ingest key.
