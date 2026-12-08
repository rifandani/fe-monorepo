# Observability

Both apps send traces, metrics and logs over OTLP to Maple, the Telemetry Backend ([ADR-0018](adr/0018-maple-is-the-telemetry-backend.md)).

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

## Production (self-hosted)

Run the same binary on a server that you control. Maple Cloud is not used.

1. Install Maple on the server (macOS or Linux): `curl -fsSL https://maple.dev/cli/install | sh`, or Homebrew.
2. Make two values of 16 or more characters, for example with `openssl rand -base64 24`:
   - `MAPLE_LOCAL_INGEST_KEY`: the apps send it to write telemetry.
   - `MAPLE_LOCAL_ACCESS_TOKEN`: people and agents use it to read telemetry. It also runs raw SQL.
3. Start Maple with both values in its env:

   ```bash
   MAPLE_TELEMETRY=off maple start --host 0.0.0.0 --advertise-host telemetry.example.com --offline -d
   ```

4. Put a TLS reverse proxy (for example Caddy) in front of port 4318. A page on `https` cannot send to `http`.
5. Set the env values of each app:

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
