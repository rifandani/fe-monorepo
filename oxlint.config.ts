import { strict as effectStrict } from "@effect/tsgo/oxlint-presets";
import { defineConfig } from "oxlint";
import type { OxlintConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import react from "ultracite/oxlint/react";
import tanstack from "ultracite/oxlint/tanstack";
import tanstackJsPlugins from "ultracite/oxlint/tanstack/js-plugins";

const presets: OxlintConfig[] = [
  core,
  antiSlop,
  selectJsPlugins(["react-doctor"]),
  react,
  tanstack,
  tanstackJsPlugins,
  effectStrict,
];

const timeAndRandomnessReads = [
  ["Date", "now", "Read the time through `Clock` or `DateTime` from Effect."],
  ["Math", "random", "Read random values through `Random` from Effect."],
  ["crypto", "randomUUID", "Read random values through `Random` from Effect."],
  [
    "crypto",
    "getRandomValues",
    "Read random values through `Random` from Effect.",
  ],
].map(([object, property, message]) => ({ object, property, message }));

const rules: OxlintConfig["rules"] = {
  "comments/no-comments": "error",
  "comments/directive-reason": "error",
  "effect-config/no-scattered-read-env": "error",
  "effect-tests/no-manual-effect-runtime-in-tests": "error",
  "persistence/versioned-kvs-key": "error",
  "state/no-boolean-flag-cluster": "warn",
  "tanstack-form/submit-awaits-mutation": "error",
  "tanstack-query/explicit-retry": "error",
  "tanstack-query/mutations-fail-offline": "error",
  "anti-slop-effect/no-array-method-this-argument": "error",
  "anti-slop-effect/no-manual-effect-error-tag": "error",
  "anti-slop-effect/no-manual-tag-comparison": "error",
  "anti-slop-effect/no-manual-tagged-construction": "error",
  "anti-slop-effect/no-manual-tagged-type": "error",
  "anti-slop-effect/no-service-constructor-imports": "error",
  "anti-slop-effect/prefer-effect-match": "error",
  "anti-slop-effect/prefer-record-functions": "error",
  "anti-slop-effect/prefer-tagged-error-handling": "error",
  "anti-slop-effect/require-cause-when-narrowing": "error",
  "anti-slop-effect/require-operation-span": "error",
  "landmines/no-fixed-sleep": "error",
  "landmines/no-flake-masking": "error",
  "landmines/no-flake-masking-timeout": ["warn", { check: "timeout" }],
  "landmines/no-test-doubles": "warn",
  "landmines/no-unowned-task": "error",
  "landmines/no-unsignaled-poll": "error",
  "landmines-upstream/no-clipboard-read-text": "error",
  "landmines-upstream/no-cold-import-in-test": "error",
  "landmines-upstream/no-cold-start-in-test": "error",
  "landmines-upstream/no-conditional-expect": "error",
  "landmines-upstream/no-elapsed-time-bound": "error",
  "landmines-upstream/no-imported-mutation": "error",
  "landmines-upstream/no-parameter-branch": "error",
  "landmines-upstream/no-project-max-workers": "error",
  "landmines-upstream/no-self-container-query": "error",
  "landmines-upstream/no-shared-signal": "error",
  "landmines-upstream/no-silent-catch": "error",
  "landmines-upstream/no-stale-render-assertion": "error",
  "landmines-upstream/no-styling-class-assertion": "error",
  "landmines-upstream/strict-msw": "error",
  "sort-keys": "off",
  "no-inline-comments": "off",
  "no-nested-ternary": "off",
  "unicorn/no-array-reduce": "off",
  "unicorn/no-array-method-this-argument": "off",
  "react/jsx-no-constructed-context-values": "off",
  "react/rule-suppression": "off",
  "unicorn/throw-new-error": "off",
  "xstate-effect/no-inline-effect": "error",
  "func-names": ["error", "always", { generators: "never" }],
  "effecttsgo/global-console-in-effect": "error",
  "effecttsgo/global-date-in-effect": "error",
  "effecttsgo/yield-in-call-argument": "error",
  "no-restricted-properties": ["error", ...timeAndRandomnessReads],
  "effecttsgo/unstable-api-usage": "off",
  "typescript/only-throw-error": [
    "error",
    {
      allow: [
        {
          from: "package",
          package: "@tanstack/router-core",
          name: ["Redirect", "NotFoundError"],
        },
      ],
    },
  ],
};

const uiRules: OxlintConfig["rules"] = {
  "ui/mono-for-code-only": "error",
  "ui/no-colored-side-border": "error",
  "ui/no-decorative-style": "error",
  "ui/no-nested-modal": "error",
  "ui/no-sparkle-icon": "error",
  "ui/no-state-font-weight": "error",
  "ui/no-text-max-width": "error",
  "ui/one-primary-button": "error",
  "ui/plain-copy": "error",
  "ui/single-input-label": "error",
  "react-doctor/anchor-target-exists": "error",
  "react-doctor/design-no-space-on-flex-children": "error",
  "react-doctor/design-no-vague-button-label": "error",
  "react-doctor/no-arbitrary-px-font-size": "error",
  "react-doctor/no-aria-invalid-without-description": "error",
  "react-doctor/no-auto-scrolling-content": "error",
  "react-doctor/no-dark-mode-glow": "error",
  "react-doctor/no-decorative-blur-orb": "error",
  "react-doctor/no-decorative-grid-background": "error",
  "react-doctor/no-decorative-pulse": "error",
  "react-doctor/no-deprecated-tailwind-class": "error",
  "react-doctor/no-dynamic-tailwind-class-fragment": "error",
  "react-doctor/no-empty-card-shell": "error",
  "react-doctor/no-excessive-card-surfaces": "error",
  "react-doctor/no-fake-browser-chrome": "error",
  "react-doctor/no-full-viewport-width": "error",
  "react-doctor/no-generic-marketing-copy": "error",
  "react-doctor/no-hover-only-reveal": "error",
  "react-doctor/no-img-without-dimensions": "error",
  "react-doctor/no-inert-pointer-affordance": "error",
  "react-doctor/no-inert-sticky-position": "error",
  "react-doctor/no-layout-shifting-interaction-state": "error",
  "react-doctor/no-manufactured-contrast-copy": "error",
  "react-doctor/no-mixed-icon-libraries": "error",
  "react-doctor/no-nested-card-surface": "error",
  "react-doctor/no-pill-navigation-count": "error",
  "react-doctor/no-placeholder-persona-copy": "error",
  "react-doctor/no-pointer-disabled-enabled-control": "error",
  "react-doctor/no-pulsing-status-dot": "error",
  "react-doctor/no-redundant-title-tooltip": "error",
  "react-doctor/no-repeated-container-text": "error",
  "react-doctor/no-shape-assembled-illustration": "error",
  "react-doctor/no-side-tab-border": "error",
  "react-doctor/no-skipped-heading-level": "error",
  "react-doctor/no-small-form-control-text": "error",
  "react-doctor/no-smooth-scroll-without-reduced-motion": "error",
  "react-doctor/prefer-dvh-over-vh": "error",
  "react-doctor/tanstack-form-on-submit-requires-prevent-default": "error",
};

const expoRules: OxlintConfig["rules"] = {
  "react-doctor/expo-no-non-inlined-env": "error",
  "react-doctor/rn-list-data-mapped": "error",
  "react-doctor/rn-no-deep-imports": "error",
  "react-doctor/rn-no-deprecated-modules": "error",
  "react-doctor/rn-no-image-children": "error",
  "react-doctor/rn-no-legacy-expo-packages": "error",
  "react-doctor/rn-no-legacy-shadow-styles": "error",
  "react-doctor/rn-no-non-native-navigator": "error",
  "react-doctor/rn-no-panresponder": "error",
  "react-doctor/rn-no-raw-text": "error",
  "react-doctor/rn-no-scroll-state": "error",
  "react-doctor/rn-no-scrollview-mapped-list": "error",
  "react-doctor/rn-prefer-expo-image": "error",
  "react-doctor/rn-prefer-pressable": "error",
  "react-doctor/rn-pressable-shared-value-mutation": "error",
  "react-doctor/rn-reanimated-4-use-worklets-scheduler": "error",
  "react-doctor/rn-scrollview-dynamic-padding": "error",
  "react-doctor/rn-scrollview-flex-in-content-container": "error",
};

const effectHookBanMessage =
  "Do not call useEffect or useLayoutEffect outside the allowed hook and UI files. You might not need an Effect: https://react.dev/learn/you-might-not-need-an-effect. If you must sync with an external system, use or add a shared hook in @workspace/core/hooks.";

const effectHookImportBan = {
  name: "react",
  importNames: ["useEffect", "useLayoutEffect"],
  message: effectHookBanMessage,
};

const passiveEffectImportBan = {
  name: "react",
  importNames: ["useEffect"],
  message:
    "Use useLayoutEffect in this hook. The passive effects of a screen run before those of the root layout, so with useEffect the first requests of the screen start before its navigate span and are not its children.",
};

const filesAllowedToUseEffectHooks = [
  "apps/*/src/components/ui/**",
  "apps/*/src/hooks/*",
  "apps/spa/src/providers/*",
];

const packageFilesAllowedToUseEffectHooks = [
  "packages/rozenite-feature-flags-plugin/src/panel/feature-flags-panel.tsx",
  "packages/rozenite-feature-flags-plugin/src/react-native/use-feature-flags-dev-tools.ts",
];

const coreAppImport = {
  regex: "^@workspace/(?:spa|expo)(?:/|$)|^\\..*/apps/(?:spa|expo)(?:/|$)",
  message: "Shared core code must not import an app.",
};

const vendoredRepoImport = {
  regex: "(?:^|/)repos/",
  message:
    "Do not import from repos/. It holds vendored source for reference only. Import the package from node_modules.",
};

const hookPackageImport = {
  regex: "^(?:[^.n]|n[^o]|no[^d]|nod[^e]|node[^:])",
  message:
    "An agent hook runs on each Bash call. A package import adds its load time to each call (`effect`: 0.4 s of CPU). Use Node built-ins and local files only.",
};

const appWorkspaces = [
  {
    app: "spa",
    otherApp: "expo",
    message: "SPA code must not import the Expo app.",
    layoutEffectOnlyFiles: [],
  },
  {
    app: "expo",
    otherApp: "spa",
    message: "Expo code must not import the SPA app.",
    layoutEffectOnlyFiles: ["apps/expo/src/hooks/use-navigation-telemetry.ts"],
  },
];

type LintOverride = NonNullable<OxlintConfig["overrides"]>[number];

const appImportOverrides: LintOverride[] = appWorkspaces.flatMap(
  ({ app, otherApp, message, layoutEffectOnlyFiles }) => {
    const otherAppImport = {
      regex: `^@workspace/${otherApp}(?:/|$)|^\\..*/${otherApp}(?:/|$)`,
      message,
    };

    const appFiles = `apps/${app}/src/**`;

    return [
      {
        files: [appFiles],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [otherAppImport, vendoredRepoImport],
              paths: [effectHookImportBan],
            },
          ],
        },
      },
      {
        files: filesAllowedToUseEffectHooks.filter(
          (file) =>
            file.startsWith(`apps/${app}/`) || file.startsWith("apps/*/")
        ),
        rules: {
          "no-restricted-imports": [
            "error",
            { patterns: [otherAppImport, vendoredRepoImport] },
          ],
        },
      },
      ...layoutEffectOnlyFiles.map((file): LintOverride => ({
        files: [file],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [otherAppImport, vendoredRepoImport],
              paths: [passiveEffectImportBan],
            },
          ],
        },
      })),
    ];
  }
);

const allRuleNames = new Set([
  ...presets.flatMap((preset) => [
    ...Object.keys(preset.rules ?? {}),
    ...(preset.overrides ?? []).flatMap((override) =>
      Object.keys(override.rules ?? {})
    ),
  ]),
  ...Object.keys(rules ?? {}),
  ...Object.keys(uiRules ?? {}),
  ...Object.keys(expoRules ?? {}),
]);

const allRulesOff = Object.fromEntries(
  [...allRuleNames].map((rule) => [rule, "off" as const])
);

export default defineConfig({
  extends: presets,
  options: {
    typeAware: true,
    typeCheck: true,
  },
  env: core.env,
  settings: jsPluginSettings,
  jsPlugins: [
    "@xstate/effect/oxlint",
    "./tools/lint/oxlint-plugin-comments.ts",
    "./tools/lint/effect-config.ts",
    "./tools/lint/effect-tests.ts",
    "./tools/lint/persistence.ts",
    "./tools/lint/state.ts",
    "./tools/lint/tanstack-form.ts",
    "./tools/lint/tanstack-query.ts",
    {
      name: "anti-slop-effect",
      specifier: "./tools/lint/anti-slop-effect/index.ts",
    },
    { name: "landmines", specifier: "./tools/lint/landmines/index.ts" },
    { name: "ui", specifier: "./tools/lint/ui/index.ts" },
    { name: "landmines-upstream", specifier: "@interfere/landmines" },
  ],
  rules,
  overrides: [
    {
      files: ["tools/lint/anti-slop-effect/**", "tools/lint/landmines/**"],
      rules: {
        "anti-slop/no-runtime-typeof": "off",
        "anti-slop/require-readable-spacing": "off",
        "import/consistent-type-specifier-style": "off",
        "anti-slop-effect/no-service-constructor-imports": "off",
        "eslint/complexity": "off",
        "eslint/func-style": "off",
        "eslint/no-nested-ternary": "off",
        "eslint/no-use-before-define": "off",
        "eslint/no-useless-return": "off",
        "eslint/prefer-destructuring": "off",
        "promise/prefer-await-to-callbacks": "off",
        "typescript/consistent-return": "off",
        "typescript/strict-boolean-expressions": "off",
        "unicorn/consistent-function-scoping": "off",
        "unicorn/no-lonely-if": "off",
        "unicorn/prefer-array-index-of": "off",
      },
    },
    {
      files: ["apps/spa/src/**"],
      rules: {
        "jsx-a11y/label-has-associated-control": "off",
      },
    },
    {
      files: ["**/*.unit.test.ts", "**/*.unit.test.tsx", "**/e2e/**"],
      rules: {
        "anti-slop/no-module-mocking": "off",
      },
    },
    {
      files: [
        "**/*.test.ts",
        "**/*.test.tsx",
        "**/*.spec.ts",
        "**/*.spec.tsx",
        "**/e2e/**",
      ],
      rules: {
        "landmines/no-unowned-task": "off",
      },
    },
    {
      files: ["**/e2e/**", "**/scripts/**", "scripts/**", "tools/**"],
      rules: {
        "no-restricted-properties": "off",
      },
    },
    {
      files: ["evals/**"],
      rules: {
        "no-await-in-loop": "off",
        "no-restricted-properties": "off",
        "react-doctor/async-await-in-loop": "off",
        "react-doctor/no-impure-call-at-module-scope": "off",
        "react-doctor/server-sequential-independent-await": "off",
      },
    },
    {
      files: ["scripts/hooks/*.ts"],
      excludeFiles: ["scripts/hooks/*.unit.test.ts"],
      rules: {
        "no-restricted-imports": ["error", { patterns: [hookPackageImport] }],
      },
    },
    {
      files: ["apps/*/src/**", "packages/*/src/**"],
      rules: uiRules,
    },
    {
      files: ["apps/expo/src/**"],
      rules: expoRules,
    },
    {
      files: [
        "packages/core/src/i18n/locales/en-US.ts",
        "packages/core/src/i18n/locales/id-ID.ts",
      ],
      rules: {
        "ui/plain-copy": ["error", { everyString: true }],
        "unicorn/filename-case": "off",
      },
    },
    {
      files: ["apps/spa/src/app/routes/**", "apps/spa/src/features/**"],
      rules: {
        "ui/filter-state-in-url": "error",
      },
    },
    {
      files: ["apps/spa/src/features/master-design/showcases/**"],
      rules: {
        "ui/one-primary-button": "off",
      },
    },
    {
      files: ["apps/*/src/**", "packages/*/src/**"],
      excludeFiles: ["packages/core/src/utils/logger.ts"],
      rules: {
        "no-console": "error",
      },
    },
    {
      files: ["apps/*/src/components/ui/**"],
      rules: allRulesOff,
    },
    ...appImportOverrides,
    {
      files: ["packages/*/src/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          { patterns: [vendoredRepoImport], paths: [effectHookImportBan] },
        ],
      },
    },
    {
      files: packageFilesAllowedToUseEffectHooks,
      rules: {
        "no-restricted-imports": ["error", { patterns: [vendoredRepoImport] }],
      },
    },
    {
      files: ["packages/core/src/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [coreAppImport, vendoredRepoImport],
            paths: [effectHookImportBan],
          },
        ],
      },
    },
    {
      files: ["packages/core/src/hooks/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          { patterns: [coreAppImport, vendoredRepoImport] },
        ],
      },
    },
  ],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "**/apps/spa/src/app/routeTree.gen.ts",
    "**/.agents",
    "**/.claude",
    "**/.cursor",
    "**/.repos",
    "**/repos",
    "**/.impeccable",
    "docs/**",
    "apps/*/docs/**",
    "packages/*/docs/**",
  ],
});
