---
"@workspace/core": patch
"@workspace/expo": patch
"@workspace/spa": patch
"@workspace/typescript-config": patch
---

Fix the SPA service worker, which did not start in production. The precache list had each manifest icon two times, and four icons had different revisions. Thus, Workbox threw an error at startup. Offline mode, the install precache and the update prompt work again.
