import { Schema } from "effect";

import type {
  FlagIdArgs,
  ListFlagsArgs,
  SetOverrideArgs,
} from "../shared/agent-tools.ts";
import type {
  FeatureFlagDescriptor,
  FeatureFlagRow,
  FeatureFlagsSnapshot,
} from "../shared/flags.ts";

export interface FeatureFlagsSource<Id extends string = string> {
  readonly storeName: string;
  readonly flags: readonly FeatureFlagDescriptor<Id>[];
  readonly overrides: () => Readonly<Partial<Record<Id, boolean>>>;
  readonly isEnabled: (id: Id) => boolean;
  readonly setOverride: (id: Id, enabled: boolean) => void;
  readonly resetOverride: (id: Id) => void;
  readonly resetAllOverrides: () => void;
  readonly subscribeToOverrides: (listener: () => void) => () => void;
}

const decodeListFlagsArgs = Schema.decodeUnknownSync(
  Schema.UndefinedOr(
    Schema.Struct({ section: Schema.optionalKey(Schema.String) })
  )
);

const decodeFlagIdArgs = Schema.decodeUnknownSync(
  Schema.Struct({ id: Schema.String })
);

const decodeSetOverrideArgs = Schema.decodeUnknownSync(
  Schema.Struct({ id: Schema.String, enabled: Schema.Boolean })
);

const describeKnownIds = (flags: readonly FeatureFlagDescriptor[]): string =>
  flags.map((flag) => `"${flag.id}"`).join(", ") || "none";

export const createFeatureFlagsHandlers = <Id extends string>(
  source: FeatureFlagsSource<Id>
) => {
  const requireFlag = (id: string): FeatureFlagDescriptor<Id> => {
    const flag = source.flags.find((candidate) => candidate.id === id);

    if (!flag) {
      throw new Error(
        `Feature Flag "${id}" has no definition. The registry defines ${describeKnownIds(source.flags)}.`
      );
    }

    return flag;
  };

  const countOverrides = (): number => {
    const overrides = source.overrides();

    return source.flags.filter((flag) => overrides[flag.id] !== undefined)
      .length;
  };

  const toRow = (flag: FeatureFlagDescriptor<Id>): FeatureFlagRow => ({
    id: flag.id,
    label: flag.label,
    section: flag.section,
    defaultEnabled: flag.defaultEnabled,
    owner: flag.owner,
    removeBy: flag.removeBy,
    override: source.overrides()[flag.id] ?? null,
    enabled: source.isEnabled(flag.id),
  });

  const getSnapshot = (): FeatureFlagsSnapshot => ({
    storeName: source.storeName,
    overrideCount: countOverrides(),
    flags: source.flags.map(toRow),
  });

  return {
    getSnapshot,
    countOverrides,
    listFlags: (input: ListFlagsArgs | undefined): FeatureFlagsSnapshot => {
      const snapshot = getSnapshot();
      const section = decodeListFlagsArgs(input)?.section;

      return section === undefined
        ? snapshot
        : {
            ...snapshot,
            flags: snapshot.flags.filter((flag) => flag.section === section),
          };
    },
    getFlag: (input: FlagIdArgs) => ({
      flag: toRow(requireFlag(decodeFlagIdArgs(input).id)),
    }),
    setOverride: (input: SetOverrideArgs) => {
      const { id, enabled } = decodeSetOverrideArgs(input);
      const flag = requireFlag(id);

      source.setOverride(flag.id, enabled);

      return { flag: toRow(flag) };
    },
    resetOverride: (input: FlagIdArgs) => {
      const flag = requireFlag(decodeFlagIdArgs(input).id);
      const cleared = source.overrides()[flag.id] === undefined ? 0 : 1;

      source.resetOverride(flag.id);

      return { cleared, flag: toRow(flag) };
    },
    resetAllOverrides: () => {
      const cleared = countOverrides();

      source.resetAllOverrides();

      return { cleared };
    },
  };
};
