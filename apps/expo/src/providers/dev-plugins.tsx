import { useAtom } from "@effect/atom-react";
import {
  createSection,
  useRozeniteControlsPlugin,
} from "@rozenite/controls-plugin";
import {
  createExpoFileSystemAdapter,
  useFileSystemDevTools,
} from "@rozenite/file-system-plugin";
import { useNetworkActivityDevTools } from "@rozenite/network-activity-plugin";
import { RozeniteOverlay } from "@rozenite/overlay-plugin";
import { usePerformanceMonitorDevTools } from "@rozenite/performance-monitor-plugin";
import { useReactNavigationDevTools } from "@rozenite/react-navigation-plugin";
import { useRequireProfilerDevTools } from "@rozenite/require-profiler-plugin";
import {
  createMMKVStorageAdapter,
  useRozeniteStoragePlugin,
} from "@rozenite/storage-plugin";
import { useTanStackQueryDevTools } from "@rozenite/tanstack-query-plugin";
import { themes } from "@workspace/core/constants/core";
import {
  localeNames,
  locales,
  localeSchema,
} from "@workspace/core/i18n/locale";
import { useFeatureFlagsDevTools } from "@workspace/rozenite-feature-flags-plugin";
import { Schema } from "effect";
import * as FileSystem from "expo-file-system";
import { useNavigationContainerRef } from "expo-router";

import { featureFlagsDevToolsSource } from "@/lib/feature-flags/dev-tools-source";
import { useFeatureEnabled } from "@/lib/feature-flags/is-enabled";
import { appStorage, appStorageId } from "@/lib/layers/mmkv";
import { persistence } from "@/lib/layers/persistence";
import { queryClient } from "@/providers/query/client";

const storageAdapters = [
  createMMKVStorageAdapter({ storages: { [appStorageId]: appStorage } }),
];

const fileSystemAdapter = createExpoFileSystemAdapter(FileSystem);

const isTheme = Schema.is(Schema.Literals(themes));
const isLocale = Schema.is(localeSchema);

const useAppControls = () => {
  const [theme, setTheme] = useAtom(persistence.themeAtom);
  const [locale, setLocale] = useAtom(persistence.localeAtom);

  useRozeniteControlsPlugin({
    sections: [
      createSection({
        id: "preferences",
        title: "Preferences",
        items: [
          {
            id: "theme",
            type: "select",
            title: "Theme",
            value: theme,
            options: themes.map((value) => ({ label: value, value })),
            onUpdate: (next) => {
              if (isTheme(next)) {
                setTheme(next);
              }
            },
          },
          {
            id: "locale",
            type: "select",
            title: "Language",
            value: locale,
            options: locales.map((value) => ({
              label: localeNames[value],
              value,
            })),
            onUpdate: (next) => {
              if (isLocale(next)) {
                setLocale(next);
              }
            },
          },
        ],
      }),
      createSection({
        id: "server-state",
        title: "Server state",
        items: [
          {
            id: "invalidate-queries",
            type: "button",
            title: "Refetch all queries",
            actionLabel: "Invalidate",
            onPress: () => {
              void queryClient.invalidateQueries();
            },
          },
          {
            id: "clear-query-cache",
            type: "button",
            title: "Clear the query cache",
            actionLabel: "Clear",
            onPress: () => {
              queryClient.clear();
            },
          },
        ],
      }),
    ],
  });
};

export const DevPlugins = () => {
  const navigationRef = useNavigationContainerRef();
  const showDesignOverlay = useFeatureEnabled("designOverlay");

  useTanStackQueryDevTools(queryClient);
  useReactNavigationDevTools({ ref: navigationRef });
  useNetworkActivityDevTools();
  usePerformanceMonitorDevTools();
  useRequireProfilerDevTools();
  useRozeniteStoragePlugin({ storages: storageAdapters });
  useFileSystemDevTools({ adapter: fileSystemAdapter });
  useFeatureFlagsDevTools(featureFlagsDevToolsSource);
  useAppControls();

  return showDesignOverlay ? <RozeniteOverlay /> : null;
};
