---
"@workspace/spa": patch
---

After an update of the app, a returning visitor downloads only the JavaScript files that changed. An import map holds the file names, so one edit no longer renames the files that import it. Vite adds the map after all HTML hooks, so the build now sorts the head of the finished page.

The Login page is in the first load, because each signed-out visitor goes there. Its first paint is about 8% faster on a slow phone.

The build uses the Rust React Compiler (`oxc-transform-react`) in place of the Babel plugin, and lazy barrels. These options and the import map are experimental in Vite and Rolldown.
