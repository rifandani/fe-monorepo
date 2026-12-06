import {
  createRozeniteRpc,
  useRozeniteDevToolsClient,
} from "@rozenite/plugin-bridge";
import type { RozeniteRpc } from "@rozenite/plugin-bridge";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";

import {
  FEATURE_FLAGS_PLUGIN_ID,
  fuzzyMatch,
  groupBySection,
  toKebab,
} from "../shared/flags.ts";
import type {
  FeatureFlagRow,
  FeatureFlagsEventMap,
  FeatureFlagsMethods,
  FeatureFlagsSnapshot,
} from "../shared/flags.ts";

type Rpc = RozeniteRpc<FeatureFlagsMethods>;

const css = `
:root {
  color-scheme: light dark;
  --bg: #ffffff; --surface: #f9f9f8; --border: #e6e6e6; --text: #0a0a0a;
  --muted: #5e5e5e; --faint: #9a9a9a; --accent: #2563eb; --danger: #c2143f;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0a0a0a; --surface: #111111; --border: #1f1f1f; --text: #ffffff;
    --muted: #a3a3a3; --faint: #5c5c5c; --accent: #60a5fa; --danger: #ff4f7b;
  }
}
html, body, #root { margin: 0; height: 100%; background: var(--bg); color: var(--text); }
body { font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; }
button { font: inherit; color: inherit; cursor: pointer; }
button:disabled { cursor: default; opacity: 0.4; }
button:focus-visible, input:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
`;

const styles = {
  root: { display: "flex", flexDirection: "column", height: "100%" },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    padding: "8px 10px",
  },
  title: { fontFamily: "system-ui, sans-serif", fontSize: 13, fontWeight: 600 },
  meta: { color: "var(--muted)" },
  outlineButton: {
    border: "1px solid var(--border)",
    background: "var(--surface)",
    borderRadius: 4,
    padding: "2px 8px",
  },
  filter: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 10px",
    borderTop: "1px solid var(--border)",
    borderBottom: "1px solid var(--border)",
    color: "var(--muted)",
  },
  input: {
    flex: 1,
    minWidth: 0,
    border: 0,
    background: "transparent",
    color: "var(--text)",
    font: "inherit",
    outline: "none",
  },
  list: { flex: 1, minHeight: 0, overflowY: "auto", margin: 0, padding: 0 },
  sectionTitle: {
    position: "sticky",
    top: 0,
    margin: 0,
    padding: "4px 10px",
    background: "var(--bg)",
    color: "var(--muted)",
    fontFamily: "system-ui, sans-serif",
    fontSize: 10,
    fontWeight: 500,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  },
  rows: { listStyle: "none", margin: 0, padding: 0 },
  message: {
    padding: 16,
    textAlign: "center",
    color: "var(--muted)",
    fontFamily: "system-ui, sans-serif",
  },
  error: {
    margin: "6px 10px",
    padding: "6px 8px",
    border: "1px solid var(--danger)",
    borderRadius: 4,
    color: "var(--danger)",
  },
} satisfies Record<string, CSSProperties>;

const rowStyle = (flag: FeatureFlagRow): CSSProperties => ({
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: 8,
  padding: "6px 10px",
  background: flag.override === null ? undefined : "var(--surface)",
  boxShadow: flag.override === null ? undefined : "inset 2px 0 0 var(--accent)",
  color: flag.enabled ? "var(--text)" : "var(--muted)",
});

const dotStyle = (flag: FeatureFlagRow): CSSProperties => {
  const overridden = flag.override !== null;
  let background = "var(--faint)";

  if (overridden) {
    background = "var(--accent)";
  } else if (flag.enabled) {
    background = "var(--muted)";
  }

  return {
    width: 6,
    height: 6,
    flexShrink: 0,
    borderRadius: "50%",
    background,
  };
};

const FlagSwitch = ({
  flag,
  onToggle,
}: {
  flag: FeatureFlagRow;
  onToggle: (enabled: boolean) => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={flag.enabled}
    aria-label={flag.label}
    onClick={() => {
      onToggle(!flag.enabled);
    }}
    style={{
      width: 28,
      height: 16,
      flexShrink: 0,
      padding: 2,
      border: 0,
      borderRadius: 999,
      background: flag.enabled ? "var(--text)" : "var(--border)",
    }}
  >
    <span
      aria-hidden="true"
      style={{
        display: "block",
        width: 12,
        height: 12,
        borderRadius: "50%",
        background: "var(--bg)",
        transform: flag.enabled ? "translateX(12px)" : undefined,
        transition: "transform 120ms ease-out",
      }}
    />
  </button>
);

const FlagRowItem = ({
  flag,
  onSet,
  onReset,
}: {
  flag: FeatureFlagRow;
  onSet: (id: string, enabled: boolean) => void;
  onReset: (id: string) => void;
}) => {
  const displayId = toKebab(flag.id);

  return (
    <li
      style={rowStyle(flag)}
      title={`${flag.label} · default ${flag.defaultEnabled ? "on" : "off"} · owner @${flag.owner} · remove by ${flag.removeBy}`}
    >
      <span aria-hidden="true" style={dotStyle(flag)} />
      <span
        style={{
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {displayId}
      </span>
      {flag.override === null ? null : (
        <button
          type="button"
          aria-label={`Reset ${displayId} to default`}
          onClick={() => {
            onReset(flag.id);
          }}
          style={{ ...styles.outlineButton, padding: "0 6px" }}
        >
          ↺
        </button>
      )}
      <FlagSwitch
        flag={flag}
        onToggle={(enabled) => {
          onSet(flag.id, enabled);
        }}
      />
    </li>
  );
};

type PanelClient = NonNullable<
  ReturnType<typeof useRozeniteDevToolsClient<FeatureFlagsEventMap>>
>;

type Run = (call: (connected: Rpc) => Promise<FeatureFlagsSnapshot>) => void;

const listenForChanges = (
  client: PanelClient,
  rpc: Rpc,
  run: Run
): (() => void) => {
  const refresh = () => {
    run(async (connected) => await connected.method("getSnapshot").invoke());
  };

  refresh();
  const subscription = client.onMessage("flags-changed", refresh);

  return () => {
    subscription.remove();
    rpc.close();
  };
};

const useFeatureFlagsSnapshot = () => {
  const client = useRozeniteDevToolsClient<FeatureFlagsEventMap>({
    pluginId: FEATURE_FLAGS_PLUGIN_ID,
  });

  const rpc = useMemo<Rpc | null>(
    () => (client ? createRozeniteRpc<FeatureFlagsMethods>(client) : null),
    [client]
  );

  const [snapshot, setSnapshot] = useState<FeatureFlagsSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback<Run>(
    (call) => {
      if (!rpc) {
        return;
      }

      void (async () => {
        try {
          setSnapshot(await call(rpc));
          setError(null);
        } catch (error_) {
          setError(error_ instanceof Error ? error_.message : String(error_));
        }
      })();
    },
    [rpc]
  );

  useEffect(
    () => (client && rpc ? listenForChanges(client, rpc, run) : undefined),
    [client, rpc, run]
  );

  return { connected: client !== null, snapshot, error, run };
};

const PanelHeader = ({
  snapshot,
  onResetAll,
}: {
  snapshot: FeatureFlagsSnapshot;
  onResetAll: () => void;
}) => (
  <div style={styles.header}>
    <span style={styles.title}>flags</span>
    <span style={styles.meta}>{snapshot.storeName}</span>
    <button
      type="button"
      style={styles.outlineButton}
      disabled={snapshot.overrideCount === 0}
      onClick={onResetAll}
    >
      {`reset all (${snapshot.overrideCount})`}
    </button>
  </div>
);

const FlagFilter = ({
  query,
  matched,
  total,
  onQueryChange,
}: {
  query: string;
  matched: number;
  total: number;
  onQueryChange: (query: string) => void;
}) => (
  <label style={styles.filter}>
    <span aria-hidden="true">/</span>
    <input
      type="search"
      value={query}
      onChange={(event) => {
        onQueryChange(event.target.value);
      }}
      placeholder="fuzzy filter"
      aria-label="Fuzzy filter feature flags"
      style={styles.input}
    />
    <span>
      {matched}/{total}
    </span>
  </label>
);

const FlagSections = ({
  flags,
  onSet,
  onReset,
}: {
  flags: readonly FeatureFlagRow[];
  onSet: (id: string, enabled: boolean) => void;
  onReset: (id: string) => void;
}) => {
  const sections = groupBySection(flags);

  if (sections.length === 0) {
    return <p style={styles.message}>No flags match.</p>;
  }

  return sections.map(([section, sectionFlags]) => (
    <section key={section}>
      <h3 style={styles.sectionTitle}>
        {section} <span style={{ opacity: 0.7 }}>{sectionFlags.length}</span>
      </h3>
      <ul style={styles.rows}>
        {sectionFlags.map((flag) => (
          <FlagRowItem
            key={flag.id}
            flag={flag}
            onSet={onSet}
            onReset={onReset}
          />
        ))}
      </ul>
    </section>
  ));
};

const PanelStatus = ({ connected }: { connected: boolean }) => (
  <>
    <style>{css}</style>
    <p style={styles.message}>
      {connected ? "Loading Feature Flags…" : "Connecting to the app…"}
    </p>
  </>
);

const ErrorAlert = ({ error }: { error: string | null }) =>
  error === null ? null : (
    <p role="alert" style={styles.error}>
      {error}
    </p>
  );

const FeatureFlagsPanel = () => {
  const { connected, snapshot, error, run } = useFeatureFlagsSnapshot();
  const [query, setQuery] = useState("");

  if (!snapshot) {
    return <PanelStatus connected={connected} />;
  }

  const filtered = snapshot.flags.filter((flag) =>
    fuzzyMatch(query, flag.id, toKebab(flag.id), flag.label, flag.section)
  );

  return (
    <div
      style={styles.root}
      data-feature-flag-store={snapshot.storeName}
      data-feature-flag-count={snapshot.flags.length}
    >
      <style>{css}</style>
      <PanelHeader
        snapshot={snapshot}
        onResetAll={() => {
          run(async (rpc) => await rpc.method("resetAllOverrides").invoke());
        }}
      />
      <FlagFilter
        query={query}
        matched={filtered.length}
        total={snapshot.flags.length}
        onQueryChange={setQuery}
      />
      <ErrorAlert error={error} />
      <div style={styles.list}>
        <FlagSections
          flags={filtered}
          onSet={(id, enabled) => {
            run(
              async (rpc) =>
                await rpc.method("setOverride").invoke({ id, enabled })
            );
          }}
          onReset={(id) => {
            run(
              async (rpc) => await rpc.method("resetOverride").invoke({ id })
            );
          }}
        />
      </div>
    </div>
  );
};

export default FeatureFlagsPanel;
