---
"@workspace/core": patch
"@workspace/expo": patch
"@workspace/spa": patch
"@workspace/typescript-config": patch
---

Each Defect goes to telemetry. A service worker that does not register (SPA) and a screen that fails to render (Expo) now each write a failed span and an Error log. The Expo error screen shows a translated message and a translated "Try again" button, not the raw error text.
