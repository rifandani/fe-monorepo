import type { RozeniteConfig } from "@rozenite/vite-plugin";

export default {
  panels: [
    {
      name: "Feature Flags",
      source: "./src/panel/feature-flags-panel.tsx",
    },
  ],
  integrations: ["react-native"],
} satisfies RozeniteConfig;
