import { useRozenitePluginAgentTool } from "@rozenite/agent-bridge";
import {
  createRozeniteRpc,
  useRozeniteDevToolsClient,
} from "@rozenite/plugin-bridge";
import { useEffect, useMemo } from "react";

import { featureFlagsToolDefinitions } from "../shared/agent-tools.ts";
import { FEATURE_FLAGS_PLUGIN_ID } from "../shared/flags.ts";
import type {
  FeatureFlagsEventMap,
  FeatureFlagsMethods,
  FeatureFlagsSnapshot,
} from "../shared/flags.ts";
import { createFeatureFlagsHandlers } from "./handlers.ts";
import type { FeatureFlagsSource } from "./handlers.ts";

type Handlers = ReturnType<typeof createFeatureFlagsHandlers>;

type PanelClient = NonNullable<
  ReturnType<typeof useRozeniteDevToolsClient<FeatureFlagsEventMap>>
>;

// oxlint-disable-next-line eslint/require-await -- the RPC contract needs a Promise, and the device handlers are synchronous
const replyWith = async (
  snapshot: FeatureFlagsSnapshot
): Promise<FeatureFlagsSnapshot> => snapshot;

const servePanelAndPushChanges = <Id extends string>(
  client: PanelClient,
  handlers: Handlers,
  source: FeatureFlagsSource<Id>
): (() => void) => {
  const rpc = createRozeniteRpc<FeatureFlagsMethods>(client);

  const snapshotAfter = async (
    mutate: () => void
  ): Promise<FeatureFlagsSnapshot> => {
    mutate();

    return await replyWith(handlers.getSnapshot());
  };

  const subscriptions = [
    rpc.handle(
      "getSnapshot",
      async () => await replyWith(handlers.getSnapshot())
    ),
    rpc.handle(
      "setOverride",
      async (params) =>
        await snapshotAfter(() => {
          handlers.setOverride(params);
        })
    ),
    rpc.handle(
      "resetOverride",
      async (params) =>
        await snapshotAfter(() => {
          handlers.resetOverride(params);
        })
    ),
    rpc.handle(
      "resetAllOverrides",
      async () =>
        await snapshotAfter(() => {
          handlers.resetAllOverrides();
        })
    ),
  ];

  const unsubscribe = source.subscribeToOverrides(() => {
    client.send("flags-changed", {
      overrideCount: handlers.countOverrides(),
    });
  });

  return () => {
    unsubscribe();

    for (const subscription of subscriptions) {
      subscription.remove();
    }

    rpc.close();
  };
};

const useFeatureFlagsAgentTools = (handlers: Handlers) => {
  useRozenitePluginAgentTool({
    pluginId: FEATURE_FLAGS_PLUGIN_ID,
    tool: featureFlagsToolDefinitions.listFlags,
    handler: (args) => handlers.listFlags(args),
  });
  useRozenitePluginAgentTool({
    pluginId: FEATURE_FLAGS_PLUGIN_ID,
    tool: featureFlagsToolDefinitions.getFlag,
    handler: (args) => handlers.getFlag(args),
  });
  useRozenitePluginAgentTool({
    pluginId: FEATURE_FLAGS_PLUGIN_ID,
    tool: featureFlagsToolDefinitions.setOverride,
    handler: (args) => handlers.setOverride(args),
  });
  useRozenitePluginAgentTool({
    pluginId: FEATURE_FLAGS_PLUGIN_ID,
    tool: featureFlagsToolDefinitions.resetOverride,
    handler: (args) => handlers.resetOverride(args),
  });
  useRozenitePluginAgentTool({
    pluginId: FEATURE_FLAGS_PLUGIN_ID,
    tool: featureFlagsToolDefinitions.resetAllOverrides,
    handler: () => handlers.resetAllOverrides(),
  });
};

export const useFeatureFlagsDevTools = <Id extends string>(
  source: FeatureFlagsSource<Id>
): void => {
  const handlers = useMemo(() => createFeatureFlagsHandlers(source), [source]);

  useFeatureFlagsAgentTools(handlers);

  const client = useRozeniteDevToolsClient<FeatureFlagsEventMap>({
    pluginId: FEATURE_FLAGS_PLUGIN_ID,
  });

  useEffect(
    () =>
      client ? servePanelAndPushChanges(client, handlers, source) : undefined,
    [client, handlers, source]
  );
};
