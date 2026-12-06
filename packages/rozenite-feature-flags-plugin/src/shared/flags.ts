export const FEATURE_FLAGS_PLUGIN_ID =
  "@workspace/rozenite-feature-flags-plugin" as const;

export interface FeatureFlagDescriptor<Id extends string = string> {
  readonly id: Id;
  readonly label: string;
  readonly section: string;
  readonly defaultEnabled: boolean;
  readonly owner: string;
  readonly removeBy: string;
}

// oxlint-disable-next-line typescript/consistent-type-definitions -- an agent list row must be assignable to Record<string, unknown>, and only a type alias is
export type FeatureFlagRow = {
  readonly id: string;
  readonly label: string;
  readonly section: string;
  readonly defaultEnabled: boolean;
  readonly owner: string;
  readonly removeBy: string;
  readonly override: boolean | null;
  readonly enabled: boolean;
};

export interface FeatureFlagsSnapshot {
  readonly storeName: string;
  readonly overrideCount: number;
  readonly flags: readonly FeatureFlagRow[];
}

// oxlint-disable-next-line typescript/consistent-type-definitions -- createRozeniteRpc needs Record<string, method>, and only a type alias is assignable to it
export type FeatureFlagsMethods = {
  getSnapshot: () => Promise<FeatureFlagsSnapshot>;
  setOverride: (params: {
    readonly id: string;
    readonly enabled: boolean;
  }) => Promise<FeatureFlagsSnapshot>;
  resetOverride: (params: {
    readonly id: string;
  }) => Promise<FeatureFlagsSnapshot>;
  resetAllOverrides: () => Promise<FeatureFlagsSnapshot>;
};

// oxlint-disable-next-line typescript/consistent-type-definitions -- the plugin bridge needs Record<string, unknown>, and only a type alias is assignable to it
export type FeatureFlagsEventMap = {
  "flags-changed": { readonly overrideCount: number };
};

const lowerToUpper = /(?<lower>[a-z0-9])(?<upper>[A-Z])/gu;

export const toKebab = (id: string): string =>
  id
    .replaceAll(lowerToUpper, "$<lower>-$<upper>")
    .replaceAll("_", "-")
    .toLowerCase();

const containsInOrder = (haystack: string, query: string): boolean => {
  let matched = 0;

  for (const char of haystack.toLowerCase()) {
    if (char === query[matched]) {
      matched += 1;
    }

    if (matched === query.length) {
      return true;
    }
  }

  return false;
};

export const fuzzyMatch = (query: string, ...haystacks: string[]): boolean => {
  const normalized = query.trim().toLowerCase();

  return (
    normalized.length === 0 ||
    haystacks.some((haystack) => containsInOrder(haystack, normalized))
  );
};

export const groupBySection = <Flag extends { readonly section: string }>(
  flags: readonly Flag[]
): readonly (readonly [string, readonly Flag[]])[] => {
  const groups = new Map<string, Flag[]>();

  for (const flag of flags) {
    const list = groups.get(flag.section) ?? [];
    list.push(flag);
    groups.set(flag.section, list);
  }

  return [...groups.entries()];
};
