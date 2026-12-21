interface Build {
  readonly development: boolean;
  readonly target: string | null | undefined;
}

const environmentName = ({ development, target }: Build) => {
  if (development) {
    return "development";
  }

  return target === "preview" ? "preview" : "production";
};

export const deploymentEnvironmentAttributes = (build: Build) => ({
  "deployment.environment.name": environmentName(build),
});
