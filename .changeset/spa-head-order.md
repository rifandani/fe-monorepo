---
"@workspace/spa": patch
---

Put the `<head>` tags in the capo.js order, in `index.html` and in the build. The build no longer adds a second set of icon tags and a third `theme-color` tag. The new checks `check:head` and `check:head:build` run in CI.
