import fs from "node:fs";

import { simpleSitemapAndIndex } from "sitemap";

const OUTPUT_PATH = "./public/sitemap.xml";

const DOMAIN = "https://spa.com";

console.log("🚀 Generating sitemap...");

// oxlint-disable-next-line react-doctor/no-impure-call-at-module-scope -- this CLI script runs once per build, not per SSR request
const lastmod = new Date().toISOString();

try {
  await simpleSitemapAndIndex({
    destinationDir: "./public",
    gzip: false,
    hostname: DOMAIN,
    sourceData: [
      { lastmod, url: "/" },
      { lastmod, url: "/login" },
    ],
  });
  fs.renameSync("public/sitemap-0.xml", "public/sitemap.xml");
  fs.unlinkSync("public/sitemap-index.xml");
  console.log(`✅ Sitemap generated successfully at: ${OUTPUT_PATH}`);
  console.log(`🌐 Domain: ${DOMAIN}`);
} catch (error) {
  console.error("❌ Error generating sitemap:", error);
  process.exit(1);
}
