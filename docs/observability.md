# Observability

Both apps send traces, metrics and logs over OTLP to Maple, the Telemetry Backend ([ADR-0016](adr/0016-maple-is-the-telemetry-backend.md)).

## Development

1. Install Maple one time: `brew install Makisuo/tap/maple`.
2. Start it: `bun maple:start`. Stop it: `bun maple:stop`. Logs: `~/.maple/maple.log`.
3. Open the dashboard at `http://127.0.0.1:4318`.

The spa dev server sends OTLP to its own origin, and Vite forwards `/v1/traces`, `/v1/metrics` and `/v1/logs` to `http://127.0.0.1:4318`. Expo in `__DEV__` sends to `http://127.0.0.1:4318` (iOS simulator) or `http://10.0.2.2:4318` (Android emulator). You do not set an env value for development.

## Query from a terminal or an agent

The `maple` CLI prints JSON, so a coding agent can run it and read the result.

```bash
maple services                                        # the services that sent data
maple traces --service @workspace/spa --errors --since 15m
maple trace <trace-id>                                # one trace with its spans and logs
maple logs --severity ERROR --since 1h
maple metrics show http.client.request.duration --since 1h
maple diagnose @workspace/expo --since 15m
maple query "SELECT ServiceName, count() FROM traces GROUP BY ServiceName"
```

Add `--format table` for a table that people can read.

### Find slow endpoints

Each request that `Http` sends makes a span of kind `Client` with the name `<METHOD> <Route Template>`, for example `GET /users/{id}`. A request to `/users/1` and a request to `/users/2` make the same span name. The span also has `server.address`, the host that got the request. The code-named span that sent the request (for example `authApi.login`) is its parent.

```bash
maple top-ops @workspace/spa --metric p95_duration --since 1h   # endpoints by p95 duration
maple top-ops @workspace/expo --metric error_rate --since 1h    # endpoints by error rate
maple slow-traces -s @workspace/expo --since 1h                 # the slowest traces
maple service-map -s @workspace/spa --since 1h                  # edges to external hosts
maple service-map -s @workspace/expo -e production --since 1d   # production data only
```

`top-ops` takes the service name as an argument, not as `-s`. Its list also has the code-named spans; the endpoints are the names that start with a method.

Both apps send the resource attribute `deployment.environment.name`: `development` from a dev server or a `__DEV__` build, else `production`. The `-e` flag of `slow-traces` and `service-map` reads it, so production data and development data stay apart on one Maple server.

The service map shows an edge to the API host only when the app calls that host directly. If the spa sends its API requests to its own origin (for example through portless), the edge goes to that origin.

### Get all telemetry of the Visit of one Defect

Each span and log carries `session.id`: the id of its Visit ([ADR-0019](adr/0019-product-telemetry-without-the-maple-sdk.md)). Metrics do not carry it. A new Visit starts when the app opens, after 30 min idle, and at End Session. In the spa, the app opens when a tab opens. A new tab and a duplicated tab each get a new Visit. A reload of a tab does not open the app, so the tab keeps its Visit. In expo, each cold start opens the app.

1. Find the Defect and its Visit id. A severity number of 17 or more is an error:

   ```bash
   maple query "SELECT Timestamp, ServiceName, Body, TraceId, LogAttributes['session.id'] AS Visit FROM logs WHERE \$__orgFilter AND SeverityNumber >= 17 AND \$__timeFilter(Timestamp) ORDER BY Timestamp DESC LIMIT 20" --since 1h
   ```

2. Get all spans of that Visit, in time order:

   ```bash
   maple query "SELECT Timestamp, ServiceName, SpanName, TraceId, Duration, StatusCode FROM traces WHERE \$__orgFilter AND SpanAttributes['session.id'] = '<visit id>' AND \$__timeFilter(Timestamp) ORDER BY Timestamp" --since 1d
   ```

3. Get all logs of that Visit:

   ```bash
   maple query "SELECT Timestamp, ServiceName, SeverityText, Body, TraceId FROM logs WHERE \$__orgFilter AND LogAttributes['session.id'] = '<visit id>' AND \$__timeFilter(Timestamp) ORDER BY Timestamp" --since 1d
   ```

Then run `maple trace <trace-id>` for one trace of the Visit. Each query must have `$__orgFilter`: if a query has `$__timeFilter` and no `$__orgFilter`, Maple refuses it. Keep the `\` before `$__orgFilter` and `$__timeFilter`, so that the shell does not expand them.

The Maple sessions page stays empty. It reads only the replay data of the Maple browser SDK, which the apps do not use.

Know these limits:

- The spa keeps the Visit of a tab in `sessionStorage`, and each tab holds a Web Lock for its Visit. A duplicated tab copies `sessionStorage`, but it cannot get the Web Lock of the first tab, so it starts a new Visit. A browser with no Web Locks API cannot tell a duplicated tab from a reload. There, a duplicated tab keeps the Visit of the first tab.
- Expo keeps the Visit only in memory. If the device stops the app in the background, the next start is a cold start, and a new Visit starts, also within 30 min.

### Find the Defects of one person

When a Session exists, each span and log carries `user.id`: the opaque id of the Session, and nothing more ([ADR-0019](adr/0019-product-telemetry-without-the-maple-sdk.md)). Metrics do not carry it. After End Session, the next span has no `user.id`, and it is in a new Visit.

For example, person 42 says "the profile page broke":

1. Find the error logs of the person, with their Visit:

   ```bash
   maple query "SELECT Timestamp, ServiceName, Body, TraceId, LogAttributes['session.id'] AS Visit FROM logs WHERE \$__orgFilter AND LogAttributes['user.id'] = '42' AND SeverityNumber >= 17 AND \$__timeFilter(Timestamp) ORDER BY Timestamp DESC LIMIT 20" --since 7d
   ```

2. Find the failed spans of the person:

   ```bash
   maple query "SELECT Timestamp, ServiceName, SpanName, TraceId, StatusMessage FROM traces WHERE \$__orgFilter AND SpanAttributes['user.id'] = '42' AND StatusCode = 'Error' AND \$__timeFilter(Timestamp) ORDER BY Timestamp DESC LIMIT 20" --since 7d
   ```

Then run `maple trace <trace-id>` for one Defect, or get all telemetry of its Visit with the recipe above. The value of `user.id` is a string, so put it in quotes.

In Maple v0.6.4, `maple users` and `maple user` work only with Maple Cloud. With the self-hosted binary, use `maple query`.

Know these limits:

- In the spa, End Session in one tab removes `user.id` in the other tabs only when they read the stored Session again, for example before a token refresh. Until then, their spans can carry the old `user.id`.
- The id comes from the auth API. In a fork, `user.id` must be an opaque id: never an email, a phone number or a name.

#### Privacy

`user.id` is personal data under laws such as GDPR and UU PDP. A fork that keeps it must state it in its privacy notice. The name, email and username of the Session never go to telemetry. The return type of `userAttributes` (`packages/core/src/lib/telemetry/user.ts`) allows only `user.id`, and a Property Test fails if a span or log carries the name, email or username.

### Find slow routes

Each route change makes one span named `navigate <Route Template>`, for example `navigate /users/{id}` ([ADR-0019](adr/0019-product-telemetry-without-the-maple-sdk.md)). The spa takes the template from the TanStack Router route, and expo takes it from the expo-router screen. A path that matches no route gives `navigate /{unmatched}`. The name never has the concrete path or the query. A change of the query or the hash only is not a route change.

The `navigate` span is a root span. A span that starts with no parent while the route loads becomes its child. Thus the requests of the route (for example `userApi.getDetail` and its `GET /users/{id}`) are in the trace of the route. This rule does not look at the cause of a span. A span that the route did not cause also becomes a child if it starts with no parent while the route loads, for example the span of a Defect. The `endSession` span of a sign-out starts before the route change, so it is not a child. Each query starts its program in a new root fiber, so at the start of a span the app cannot tell a request of the route from other work. The span ends at one of these events:

- No query and no mutation is in flight for 100 ms. The spa starts this check when the route resolves. Expo starts it when the screen changes.
- 10 s go by after the start of the check.
- The next route change starts. Then the span gets `effect.fiber.interrupted = true`, so you can remove it from a load-time ranking.

```bash
maple top-ops @workspace/spa --metric p95_duration --since 1d                    # routes and endpoints by p95 duration
maple traces -s @workspace/expo --span-name navigate --min-duration-ms 1000 --since 1d   # screen changes of 1 s or more
maple slow-traces -s @workspace/expo --since 1d                                  # the slowest traces, each with its requests
```

In the `top-ops` list, the routes are the names that start with `navigate`. Then run `maple trace <trace-id>` to see which request made a route slow.

To rank only the route changes that finished:

```bash
maple query "SELECT SpanName, count() AS Changes, quantile(0.95)(Duration) / 1000000 AS P95Ms FROM traces WHERE \$__orgFilter AND SpanName LIKE 'navigate %' AND SpanAttributes['effect.fiber.interrupted'] != 'true' AND \$__timeFilter(Timestamp) GROUP BY SpanName ORDER BY P95Ms DESC" --since 1d
```

`Duration` is in nanoseconds, so the query divides it by 1000000 to get milliseconds.

A request that starts after the `navigate` span ends (for example a background refetch) has no `navigate` parent.

## Production (self-hosted)

Run the same binary on a server that you control. Maple Cloud is not used.

1. Install Maple on the server (macOS or Linux): `curl -fsSL https://maple.dev/cli/install | sh`, or Homebrew.
2. Make two values of 16 or more characters, for example with `openssl rand -hex 24` (hex needs no `%` encoding in a header):
   - `MAPLE_LOCAL_INGEST_KEY`: the apps send it to write telemetry.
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

   | App  | Endpoint                                                           | Headers                                                                              |
   | ---- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
   | spa  | `VITE_OTEL_EXPORTER_OTLP_ENDPOINT=https://telemetry.example.com`    | `VITE_OTEL_EXPORTER_OTLP_HEADERS=Authorization=Bearer%20<MAPLE_LOCAL_INGEST_KEY>`    |
   | expo | `EXPO_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT=https://telemetry.example.com` | `EXPO_PUBLIC_OTEL_EXPORTER_OTLP_HEADERS=Authorization=Bearer%20<MAPLE_LOCAL_INGEST_KEY>` |

   Write `%20` for the space. Set the Expo values in the EAS project env.

> **Warning:** The client headers carry only the ingest key. Never put `MAPLE_LOCAL_ACCESS_TOKEN` in a `VITE_` or `EXPO_PUBLIC_` value. These values go into the client bundle, and the access token reads all telemetry.

### Agent access to production

Give the agent the URL and the access token in its shell env, not in the repo:

```bash
export MAPLE_LOCAL_URL=https://telemetry.example.com
export MAPLE_LOCAL_ACCESS_TOKEN=<access token>
maple traces --errors --since 1h
```

The self-hosted binary has no MCP server and no alerting. Only Maple Cloud has them.

## Maple Cloud

This template does not use Maple Cloud. A fork can move from the self-hosted binary to Maple Cloud with no code change, because the apps send plain OTLP. The fork changes only the endpoint and the ingest key in the env values of each app (step 6 above). The client headers still carry only the ingest key. Never put the access token in a `VITE_` or `EXPO_PUBLIC_` value.

With Maple Cloud, the fork gets these features:

- **Alerting, uptime checks, anomaly detection and cost monitoring.** This template does not have them ([out-of-scope record](../.out-of-scope/maple-cloud-features.md)).
- **The `maple users` and `maple user` commands.** They read `user.id`. With the self-hosted binary, they stay empty, and `maple query` reads `user.id` from the store ([ADR-0019](adr/0019-product-telemetry-without-the-maple-sdk.md)).
- **The MCP server and multi-user access.** The self-hosted binary has neither ([ADR-0016](adr/0016-maple-is-the-telemetry-backend.md)).

The Maple sessions page and the `maple events` command stay empty also with Maple Cloud. The sessions page needs the replay data of the Maple browser SDK, and `maple events` needs product events. The apps send neither ([ADR-0019](adr/0019-product-telemetry-without-the-maple-sdk.md)).
