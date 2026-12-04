/* oxlint-disable unicorn/prefer-module -- Expo loads this config as CommonJS */
/* oxlint-disable typescript/no-unsafe-call, typescript/no-unsafe-member-access, typescript/no-unsafe-return -- Metro passes an untyped resolver context to a CommonJS config */
const path = require("node:path");

const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

const SINGLETON_PACKAGES = [
  "react",
  "react-native",
  "@tanstack/react-query",
  "@effect/atom-react",
  "@expo/vector-icons",
  "expo-constants",
  "expo-font",
  "expo-linking",
  "expo-status-bar",
];

const appPackageJsonPath = path.join(__dirname, "package.json");

const isSingletonRequest = (moduleName) => {
  const request = String(moduleName);

  return SINGLETON_PACKAGES.some(
    (name) => request === name || request.startsWith(`${name}/`)
  );
};

config.resolver.resolveRequest = (context, moduleName, platform) =>
  context.resolveRequest(
    isSingletonRequest(moduleName)
      ? { ...context, originModulePath: appPackageJsonPath }
      : context,
    moduleName,
    platform
  );

config.transformer.minifierPath = require.resolve("metro-minify-terser");

module.exports = config;
