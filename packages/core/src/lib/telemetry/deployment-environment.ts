export const deploymentEnvironmentAttributes = ({
  development,
}: {
  development: boolean;
}) => ({
  "deployment.environment.name": development ? "development" : "production",
});
