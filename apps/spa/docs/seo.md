# SEO

Use `useSeo` to set the title, description, Open Graph tags and schema.org JSON-LD of each page:

```tsx
import { useSeo } from "@/hooks/use-seo";

function Page() {
  useSeo({ title, description });
}
```

The static tags in `index.html` are the fallback for crawlers that do not run JavaScript.

## Order of the `<head>`

The tags in `index.html` follow the [capo.js order](https://capo.rviscomi.dev/user/rules/). Vite and the PWA plugin add their tags at the end of the `<head>`, so `sortHeadTags` in `vite.config.ts` sorts the built file. CI checks both files:

```bash
bun run check:head
bun spa build && bun run check:head:build
```

The check puts `<meta name="color-scheme">` before `<title>`. The capo.js docs say this, but capo.js 2.3.1 gives that tag the lowest weight. Remove `weightOf` from `scripts/head/head-core.ts` when a release has the new weight.

## `sitemap.xml`

When you add a public page, add it to `scripts/gen-sitemap.ts`, then run:

```bash
bun spa sitemap:gen
```
