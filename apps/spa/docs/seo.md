# SEO

Use `useSeo` to set the title, description, Open Graph tags and schema.org JSON-LD of each page:

```tsx
import { useSeo } from "@/hooks/use-seo";

function Page() {
  useSeo({ title, description });
}
```

The static tags in `index.html` are the fallback for crawlers that do not run JavaScript.

## `sitemap.xml`

When you add a public page, add it to `scripts/gen-sitemap.ts`, then run:

```bash
bun sitemap:gen
```
