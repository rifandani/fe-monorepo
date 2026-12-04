/* oxlint-disable unicorn/prefer-module -- Expo loads this config as CommonJS */
module.exports = {
  plugins: ["@tamagui/babel-plugin"],
  presets: [["babel-preset-expo", { unstable_transformImportMeta: true }]],
};
