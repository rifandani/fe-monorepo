interface ResolveFeatureEnabledInput {
  isDev: boolean;
  override: boolean | undefined;
  defaultEnabled: boolean;
}

export const resolveFeatureEnabled = ({
  isDev,
  override,
  defaultEnabled,
}: ResolveFeatureEnabledInput): boolean => {
  if (!isDev) {
    return false;
  }

  if (override !== undefined) {
    return override;
  }

  return defaultEnabled;
};
