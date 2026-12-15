---
"@workspace/spa": minor
---

Make the spa agent-ready. `robots.txt` allows search and answer bots, blocks model-training crawlers, and declares Content Signals (`search=yes, ai-input=yes, ai-train=no`). A new `llms.txt` gives agents a Markdown summary of the site, and `vercel.json` sends a `Link` header that points to it and to `sitemap.xml`. The build writes `404.html`, so an unknown path gets status 404. Add each new route to the rewrite in `vercel.json`. The Open Graph and Twitter image tags now use an absolute URL.
