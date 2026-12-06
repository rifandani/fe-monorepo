import type { FeatureFlagsSource } from "@workspace/rozenite-feature-flags-plugin";

import {
  featureFlagStore,
  featureFlagStoreName,
} from "@/lib/feature-flags/feature-flag-store";
import { isFeatureEnabled } from "@/lib/feature-flags/is-enabled";
import { featureFlagRegistry } from "@/lib/feature-flags/registry";
import type { FeatureFlagId } from "@/lib/feature-flags/registry";

export const featureFlagsDevToolsSource: FeatureFlagsSource<FeatureFlagId> = {
  storeName: featureFlagStoreName,
  flags: featureFlagRegistry,
  overrides: featureFlagStore.overrides,
  isEnabled: isFeatureEnabled,
  setOverride: featureFlagStore.setOverride,
  resetOverride: featureFlagStore.resetOverride,
  resetAllOverrides: featureFlagStore.resetAllOverrides,
  subscribeToOverrides: featureFlagStore.subscribeToOverrides,
};
