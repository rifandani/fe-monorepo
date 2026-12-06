import { useAtomValue } from "@effect/atom-react";

import {
  featureFlagOverridesAtom,
  featureFlagStore,
} from "@/lib/feature-flags/feature-flag-store";
import { getFeatureFlagDefinition } from "@/lib/feature-flags/registry";
import type { FeatureFlagId } from "@/lib/feature-flags/registry";
import { resolveFeatureEnabled } from "@/lib/feature-flags/resolve-enabled";

export const isFeatureEnabled = (id: FeatureFlagId): boolean =>
  resolveFeatureEnabled({
    isDev: __DEV__,
    override: featureFlagStore.overrides()[id],
    defaultEnabled: getFeatureFlagDefinition(id).defaultEnabled,
  });

export const useFeatureEnabled = (id: FeatureFlagId): boolean => {
  const overrides = useAtomValue(featureFlagOverridesAtom);

  return resolveFeatureEnabled({
    isDev: __DEV__,
    override: overrides[id],
    defaultEnabled: getFeatureFlagDefinition(id).defaultEnabled,
  });
};
