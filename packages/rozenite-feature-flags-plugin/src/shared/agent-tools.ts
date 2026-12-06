import {
  defineAgentToolContract,
  defineRowsAgentToolContract,
} from "@rozenite/agent-shared";

import type { FeatureFlagRow } from "./flags.ts";

const idProperty = {
  type: "string",
  description:
    "Feature Flag id, in camelCase as the registry defines it (for example `designOverlay`). Run list-flags to see the ids.",
} as const;

export interface ListFlagsArgs {
  readonly section?: string;
}

interface ListFlagsResult {
  readonly storeName: string;
  readonly overrideCount: number;
  readonly flags: readonly FeatureFlagRow[];
}

export interface FlagIdArgs {
  readonly id: string;
}

export interface SetOverrideArgs extends FlagIdArgs {
  readonly enabled: boolean;
}

interface FlagResult {
  readonly flag: FeatureFlagRow;
}

interface ResetOverrideResult extends FlagResult {
  readonly cleared: number;
}

interface ResetAllOverridesResult {
  readonly cleared: number;
}

export const featureFlagsToolDefinitions = {
  listFlags: defineRowsAgentToolContract<
    ListFlagsArgs,
    ListFlagsResult,
    "flags"
  >({
    name: "list-flags",
    description:
      "List the local DEV Feature Flags of the app: id, section, default, stored override (null when none) and the effective value that the app reads now. Pass `section` to list one section only.",
    readOnly: true,
    idempotent: true,
    inputSchema: {
      type: "object",
      properties: {
        section: {
          type: "string",
          description: "Section name, for example `Rozenite`.",
        },
      },
    },
    rows: {
      key: "flags",
      fields: [
        "id",
        "label",
        "section",
        "defaultEnabled",
        "override",
        "enabled",
        "owner",
        "removeBy",
      ],
      defaultFields: ["id", "section", "override", "enabled"],
    },
  }),
  getFlag: defineAgentToolContract<FlagIdArgs, FlagResult>({
    name: "get-flag",
    description:
      "Read one Feature Flag by id, with its owner, removal date, stored override and effective value.",
    readOnly: true,
    idempotent: true,
    inputSchema: {
      type: "object",
      properties: { id: idProperty },
      required: ["id"],
    },
  }),
  setOverride: defineAgentToolContract<SetOverrideArgs, FlagResult>({
    name: "set-override",
    description:
      "Store an override for one Feature Flag on this device. The override persists in MMKV across app restarts until reset-override or reset-all-overrides clears it. Outside DEV the app ignores every override.",
    idempotent: true,
    inputSchema: {
      type: "object",
      properties: {
        id: idProperty,
        enabled: {
          type: "boolean",
          description: "The value to force: true for ON, false for OFF.",
        },
      },
      required: ["id", "enabled"],
    },
  }),
  resetOverride: defineAgentToolContract<FlagIdArgs, ResetOverrideResult>({
    name: "reset-override",
    description:
      "Remove the stored override of one Feature Flag, so that the flag uses its default again. `cleared` is 1 when an override was removed, else 0.",
    idempotent: true,
    inputSchema: {
      type: "object",
      properties: { id: idProperty },
      required: ["id"],
    },
  }),
  resetAllOverrides: defineAgentToolContract<
    undefined,
    ResetAllOverridesResult
  >({
    name: "reset-all-overrides",
    description:
      "Remove every stored Feature Flag override on this device. `cleared` is the number of overrides removed.",
    idempotent: true,
    destructive: true,
    inputSchema: { type: "object", properties: {} },
  }),
} as const;
