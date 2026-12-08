# @workspace/expo

## 1.4.0

### Minor Changes

- a704d74: Use Maple as the Telemetry Backend in place of the Grafana LGTM stack. Run it locally with `bun maple:start`, and self-host the same binary in production. The spa now also exports logs, Expo exports traces, metrics and logs through the OTLP exporters of Effect, and each Defect writes a failed span and an Error log. Both apps take an optional `*_OTEL_EXPORTER_OTLP_HEADERS` for the ingest key.

### Patch Changes

- Updated dependencies [a704d74]
  - @workspace/core@1.4.0
  - @workspace/rozenite-feature-flags-plugin@0.1.0

## 1.3.0

### Minor Changes

- 625dfa8: Start EAS Mobile Releases from release tags. A `v*` tag runs a CI-gated GitHub Actions job that starts an Android-only EAS workflow: it makes a production build when the native fingerprint changed, and otherwise publishes an OTA update to the production channel. Use the fingerprint runtime policy, keep env vars in EAS environments (with `env:push` scripts to seed them), and use bun 1.4.5 in CI and EAS.

### Patch Changes

- Updated dependencies [625dfa8]
  - @workspace/core@1.3.0
  - @workspace/rozenite-feature-flags-plugin@0.1.0

## 1.2.0

### Minor Changes

- Move spa and expo to the Effect ecosystem. Run the Session lifecycle on an XState v6 machine with Session Refresh, cross-tab Session sync, retry safety, failure classes and telemetry delivery. Add property tests and Session Model Tests. Add new lint rules, a hook-bypass guard and runtime validation. Turn on exactOptionalPropertyTypes and bump dependencies.

### Patch Changes

- Updated dependencies
  - @workspace/core@1.2.0

## 1.1.2

### Patch Changes

- Update workspace dependencies and tooling.
- Updated dependencies
  - @workspace/core@1.1.2

## 1.1.1

### Patch Changes

- Maintenance: dependency bumps (Vitest 5, MSW 3, React 19.3) and repo/tooling updates.
- Updated dependencies
  - @workspace/core@1.1.1

## 1.1.0

### Minor Changes

- #### 🚀 Features

  **UI Library Upgrade to IntentUI v3**

  - Complete migration from JustD to IntentUI v3 for both SPA and Web apps
  - Updated 80+ UI components with improved design system
  - Added new chart components: `area-chart`, `bar-chart`, `bar-list`, `line-chart`, `pie-chart`
  - Enhanced components: `avatar`, `button`, `calendar`, `checkbox`, `dialog`, `sidebar`, and more
  - Replaced `@intentui/icons` with Iconify for better icon management

  **Observability & Telemetry**

  - Added comprehensive telemetry using `@vercel/otel` for Web app
  - Implemented OpenTelemetry instrumentation for SPA app
  - Enhanced error tracking and performance monitoring
  - Added server-side telemetry with structured logging

  #### 🛠️ Infrastructure & DevOps

  **Build System & Dependencies**

  - Upgraded Bun to v1.2.19 with isolated linker configuration
  - Updated GitHub Actions workflow with `oven-sh/setup-bun`
  - Added Sherif for dependency management
  - Removed React Query from core package (moved to app-specific implementations)

  **Code Quality & Linting**

  - Enhanced ESLint configuration with Tailwind CSS plugins
  - Added support for both SPA and Web apps in linting rules
  - Improved import ordering and removed duplicates across codebase
  - Added comprehensive Tailwind CSS class name validation

  #### 📱 Mobile (Expo)
  - Added `@react-navigation/native` dependency
  - Updated `react-hook-form` to v7.59.0
  - Fixed TypeScript compilation issues

  #### 🌐 Web Applications

  **Configuration & Environment**

  - Increased server timeout to 5 minutes for both SPA and Web
  - Enhanced environment variable documentation
  - Simplified OpenTelemetry configuration
  - Added comprehensive README updates

  **Performance & UX**

  - Improved component performance with better memoization
  - Enhanced accessibility with React Aria Components
  - Added "use client" directives for proper client-side rendering

  #### 🐛 Bug Fixes
  - Fixed TypeScript compilation errors across all apps
  - Resolved import issues in slider UI components
  - Fixed linting violations across 91 files
  - Corrected color picker and date picker component behaviors

  #### 📦 Dependencies Updates
  - Major dependency bumps across all packages
  - Removed `@swc/core` from trusted dependencies
  - Updated build tools and development dependencies
  - Enhanced security with updated packages

  #### 🔧 Developer Experience
  - Moved Docker configuration to dedicated folder
  - Enhanced documentation with environment variable tutorials
  - Improved development setup instructions
  - Better error boundaries and debugging tools

### Patch Changes

- Updated dependencies
  - @workspace/core@1.1.0

## 1.0.0

### Major Changes

- First release using changeset

### Patch Changes

- Updated dependencies
  - @workspace/core@1.0.0
