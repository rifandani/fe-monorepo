# Maple Cloud features

This project does not have alerting, uptime monitoring, anomaly detection, or cloud and AI cost monitoring.

## Why this is out of scope

**Maple Cloud has these features, and we do not use Maple Cloud.** The Telemetry Backend is the self-hosted Maple binary ([ADR-0016](../docs/adr/0016-maple-is-the-telemetry-backend.md)). Maple says: "Custom dashboards, infrastructure pages and alerting are only in hosted Maple." Hosted uptime checks run from Maple's servers. Cost monitoring connects to the provider accounts (AWS, GCP, Cloudflare, Vercel, AI providers). Anomaly detection is not in the local binary. Maple Cloud costs money each month, and the template must run for free.

**The template has nothing to monitor for uptime or cost.** It is frontend only, and DummyJSON is a placeholder API (`product.md`, non-goal 1). The fork owns its servers and its provider accounts.

**A fork can get all four with no code change.** Expo sends plain OTLP, and the spa sends OTLP through the Maple Effect SDK ([ADR-0020](../docs/adr/0020-the-spa-uses-the-maple-effect-sdk.md)). A fork that moves to Maple Cloud changes only the endpoint and the ingest key (`docs/observability.md`). Maple Cloud also plays the session replays that the spa sends. The local binary shows the sessions, but it has no replay player.

## What this decision does not cover

- **Alerting that we build ourselves**, for example a scheduled workflow that runs `maple compare` or `maple errors` on production and opens an issue. That is a separate request. It needs the read access token in CI, and that token reads all telemetry.
- **A regression check before a release.** `maple compare` runs locally and compares two time windows. A step in `check:release` is a separate request.

## Prior requests

- #250: "Maple: implement more features"
