# Observability

Both apps send traces, metrics and logs over OTLP to Maple, the Telemetry Backend ([ADR-0016](adr/0016-maple-is-the-telemetry-backend.md)).

- **spa**: through the Maple Effect SDK, which also sends sessions, replays, Web Vitals and uncaught errors ([ADR-0011](adr/0011-the-spa-uses-the-maple-effect-sdk.md)).
- **expo**: plain OTLP, with the `Otlp.layer` of Effect.

## Development

1. Install Maple one time: `brew install Makisuo/tap/maple`.
2. Start it: `bun maple:start`. Stop it: `bun maple:stop`. Logs: `~/.maple/maple.log`. If a new Maple version refuses the old store, stop Maple and copy `~/.maple/data`. Then read `maple schema plan` and run `maple schema migrate --yes`.
3. Open the dashboard at `http://127.0.0.1:4318`.

The spa dev server sends to its own origin, and Vite forwards the `/v1/*` ingest paths to `http://127.0.0.1:4318`. Expo in `__DEV__` sends to `http://127.0.0.1:4318` (iOS simulator) or `http://10.0.2.2:4318` (Android emulator). You do not set an env value for development.

## Query from a terminal or an agent

The `maple` CLI prints JSON, so a coding agent can run it and read the result.

```bash
maple services                                        # the services that sent data
maple traces --service @workspace/spa --errors --since 15m
maple trace <trace-id>                                # one trace with its spans and logs
maple logs --severity ERROR --since 1h
maple metrics show http.client.request.duration --since 1h
maple diagnose @workspace/expo --since 15m
maple query "SELECT ServiceName, count() FROM traces WHERE \$__orgFilter GROUP BY ServiceName"
```

Add `--format table` for a table that people can read.

### Find slow endpoints and routes

Each request makes a span named `<METHOD> <Route Template>` (`GET /users/{id}`). Each route change makes a span named `navigate <Route Template>`, with the requests of the route as its children.

```bash
maple top-ops @workspace/spa --metric p95_duration --since 1d   # endpoints and routes by p95 duration
maple top-ops @workspace/expo --metric error_rate --since 1d    # the same names by error rate
maple slow-traces -s @workspace/expo --since 1d                 # the slowest traces, each with its requests
maple service-map -s @workspace/spa -e production --since 1d    # edges to external hosts
```

The `navigate` span ends when no query and no mutation is in flight for 100 ms, after 10 s, or when the next route change starts. In the last case it has `effect.fiber.interrupted = true`. Remove those spans from a load-time ranking.

### Filter by environment

`-e <environment>` in `slow-traces` and `service-map` reads `deployment.environment.name`:

| Value         | spa                         | expo                               |
| ------------- | --------------------------- | ---------------------------------- |
| `development` | a dev server                | a `__DEV__` build                  |
| `preview`     | a Vercel preview deployment | a build on the `preview` EAS channel |
| `production`  | each other build            | each other build                   |

The spa reads `VITE_VERCEL_ENV`, which Vercel sets when the Framework Preset is Vite. On a different host, set `VITE_VERCEL_ENV=preview` in the preview build.

### Follow one person or one session

Each span and log carries `session.id`, and `user.id` when a Session exists ([ADR-0016](adr/0016-maple-is-the-telemetry-backend.md)). Metrics carry neither. The session ids of the spa and expo are different things, so do not compare them.

1. Find the Defects of a person. For all people, remove the `user.id` condition:

   ```bash
   maple query "SELECT Timestamp, ServiceName, Body, TraceId, LogAttributes['session.id'] AS Session FROM logs WHERE \$__orgFilter AND LogAttributes['user.id'] = '42' AND SeverityNumber >= 17 AND \$__timeFilter(Timestamp) ORDER BY Timestamp DESC LIMIT 20" --since 7d
   ```

2. Get all spans of that session:

   ```bash
   maple query "SELECT Timestamp, SpanName, TraceId, Duration, StatusCode FROM traces WHERE \$__orgFilter AND SpanAttributes['session.id'] = '<session id>' AND \$__timeFilter(Timestamp) ORDER BY Timestamp" --since 7d
   ```

3. Run `maple trace <trace-id>` for one trace.

Each query needs `$__orgFilter`. Keep the `\` before `$`, so that the shell does not expand it.

The spa spans `browser.uncaught_error` and `browser.unhandled_rejection` have no `user.id`. Find the person in the other spans of the session.

### Sessions, replay and Web Vitals (spa)

The **Sessions** page of the dashboard shows each spa session with its user id, clicks, page views, errors and traces. It has no replay player. The SDK records no replay for a headless browser, unless it has a normal user agent.

Get the p75 of each Web Vital:

```bash
maple query "SELECT LogAttributes['browser.web_vital.name'] AS Name, quantile(0.75)(toFloat64OrZero(LogAttributes['browser.web_vital.value'])) AS P75, count() AS N FROM logs WHERE \$__orgFilter AND LogAttributes['browser.web_vital.name'] != '' AND \$__timeFilter(Timestamp) GROUP BY Name" --since 7d --format table
```

## Privacy

`user.id` and session replays are personal data (GDPR, UU PDP). A fork that keeps them must state it in its privacy notice.

- `user.id` must be an opaque id: never an email, a phone number or a name.
- The replay masks input values, but not page text. Put the class `rr-mask` on each element that shows a name, an email or initials. No check finds a missing `rr-mask`.
- A replay also sends console messages, and `rr-mask` does not mask them. Do not write personal data to the console.

## Production (self-hosted)

Run the same binary on a server that you control. Maple Cloud is not used.

1. Install Maple on the server (macOS or Linux): `curl -fsSL https://maple.dev/cli/install | sh`, or Homebrew.
2. Make two values of 16 or more characters, for example with `openssl rand -hex 24` (hex needs no `%` encoding in a header):
   - `MAPLE_LOCAL_INGEST_KEY`: the apps send it to write telemetry. Start it with `maple_pk_` (for example `maple_pk_<hex>`), because the spa accepts only a key in this form.
   - `MAPLE_LOCAL_ACCESS_TOKEN`: people and agents use it to read telemetry. It also runs raw SQL.
3. Keep both values only on the server and in your password manager. Put them in an env file that only root can read:

   ```bash
   sudo mkdir -p /etc/maple
   sudo tee /etc/maple/maple.env >/dev/null <<'EOF'
   MAPLE_TELEMETRY=off
   MAPLE_LOCAL_INGEST_KEY=<ingest key>
   MAPLE_LOCAL_ACCESS_TOKEN=<access token>
   EOF
   sudo chmod 600 /etc/maple/maple.env
   ```

4. Run Maple as a service that reads this file. On Linux with systemd, write `/etc/systemd/system/maple.service` (get the binary path from `which maple`):

   ```ini
   [Service]
   EnvironmentFile=/etc/maple/maple.env
   ExecStart=/usr/local/bin/maple start --host 0.0.0.0 --advertise-host telemetry.example.com --offline
   Restart=always

   [Install]
   WantedBy=multi-user.target
   ```

   Then run `sudo systemctl enable --now maple`. The service keeps Maple running, so the command has no `-d`.

5. Put a TLS reverse proxy (for example Caddy) in front of port 4318. A page on `https` cannot send to `http`.
6. Set the env values of each app:

   | App  | Endpoint                                                           | Ingest key                                                                           |
   | ---- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
   | spa  | `VITE_OTEL_EXPORTER_OTLP_ENDPOINT=https://telemetry.example.com`    | `VITE_MAPLE_INGEST_KEY=<MAPLE_LOCAL_INGEST_KEY>`                                     |
   | expo | `EXPO_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT=https://telemetry.example.com` | `EXPO_PUBLIC_OTEL_EXPORTER_OTLP_HEADERS=Authorization=Bearer%20<MAPLE_LOCAL_INGEST_KEY>` |

   In the expo value, write `%20` for the space. Set the Expo values in the EAS project env.

   Preview builds can use the same server and key, because their data has the label `preview`.

> **Warning:** The client values carry only the ingest key. Never put `MAPLE_LOCAL_ACCESS_TOKEN` in a `VITE_` or `EXPO_PUBLIC_` value. These values go into the client bundle, and the access token reads all telemetry.

### Agent access to production

Give the agent the URL and the access token in its shell env, not in the repo:

```bash
export MAPLE_LOCAL_URL=https://telemetry.example.com
export MAPLE_LOCAL_ACCESS_TOKEN=<access token>
maple traces --errors --since 1h
```

The self-hosted binary has no MCP server and no alerting.

## Maple Cloud

This template does not use Maple Cloud ([ADR-0016](adr/0016-maple-is-the-telemetry-backend.md)). The [out-of-scope record](../.out-of-scope/maple-cloud-features.md) lists the features that only Maple Cloud has, and what a fork changes to use it.
