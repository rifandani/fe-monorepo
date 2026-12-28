---
"@workspace/spa": patch
---

Visitors download about half as much JavaScript. The production build no longer contains the Component Catalog, which opens in development only, so the service worker does not precache it. The build also keeps React Aria strings only for the app languages, and one Tailwind merge engine: `cn` resolves to `tailwind-variants/merge`. Packages that load at startup are now in their own `vendor` file, so an update of the app does not download them again.
