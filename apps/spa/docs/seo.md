# SEO and agent readiness

The spa is client-rendered (SSR is a non-goal in [product.md](../../../product.md)). These files make it easy for search engines and AI agents to find, read and cite it.

Replace `https://spa.com` with the origin of your fork in each file below.

## Page metadata

Use `useSeo` to set the title, description, Open Graph tags and schema.org JSON-LD for each page at runtime in the browser.

```tsx
import { useSeo } from "@/hooks/use-seo";

function Page() {
  useSeo({
    title,
    description,
  });
}
```

The static tags in `index.html` are the fallback for crawlers that do not run JavaScript. The `<noscript>` block gives them a short summary and a link to `llms.txt`.

## Files for crawlers and agents

| File | Purpose |
| --- | --- |
| `public/robots.txt` | Allows search and answer engines, blocks model-training crawlers, and declares Content Signals (`search=yes, ai-input=yes, ai-train=no`). |
| `public/sitemap.xml` | Lists the canonical URLs. |
| `public/llms.txt` | A Markdown summary of the site and links to its docs ([llmstxt.org](https://llmstxt.org)). |
| `vercel.json` | Sends a `Link` header that points to `llms.txt` and `sitemap.xml`, and serves `llms.txt` as `text/markdown`. |

## Status codes

The build writes `dist/404.html` as a copy of `index.html`. Vercel serves it with status 404 for a path that has no file and no rewrite, and the router shows its not-found screen. When you add a route, add its path to the rewrite in `vercel.json`. If you do not, the page still works, but it gets status 404.

## `sitemap.xml`

Each time you add a public page, update `scripts/gen-sitemap.ts`, then regenerate `sitemap.xml`:

```bash
bun sitemap:gen
```

## Verify a deployment

```bash
curl -s https://spa.com/robots.txt | grep -i content-signal
```

```bash
curl -sI https://spa.com/ | grep -i '^link:'
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://spa.com/nope
```
