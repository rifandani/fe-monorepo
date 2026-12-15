---
"@workspace/core": minor
"@workspace/expo": minor
"@workspace/spa": minor
"@workspace/typescript-config": minor
---

Add `/.well-known/security.txt`, so security researchers find the private report channel. The service worker no longer replaces `/.well-known/` pages with the app shell. The login fields in both apps have autofill hints, so a password manager can identify them. The SPA dev server gives Chrome DevTools the project folder, so DevTools can save edits to disk.
