import { copyFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import optimizeLocales from "@react-aria/optimize-locales-plugin";
import tailwindcss from "@tailwindcss/vite";
import { devtools as tanstackDevtools } from "@tanstack/devtools-vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { Unhead } from "@unhead/react/vite";
import react from "@vitejs/plugin-react";
import { locales } from "@workspace/core/i18n/locale";
import { visualizer } from "rollup-plugin-visualizer";
import type { Plugin, PluginOption } from "vite";
import { defineConfig, loadEnv } from "vite";
import devtoolsJson from "vite-plugin-devtools-json";
import { VitePWA } from "vite-plugin-pwa";

import { sortHead } from "../../scripts/head/head-core";

const serveDevServiceWorker = (): Plugin => ({
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const url = req.url?.split("?")[0] ?? "";

      if (url === "/sw.js") {
        req.url = "/dev-sw.js?dev-sw";
      }

      next();
    });
  },
  name: "serve-dev-service-worker",
});

const copyIndexHtmlToNotFoundPage = (): Plugin => ({
  apply: "build",
  name: "emit-not-found-page",
  writeBundle(options) {
    const outDir = options.dir ?? path.resolve(import.meta.dirname, "dist");
    copyFileSync(
      path.join(outDir, "index.html"),
      path.join(outDir, "404.html")
    );
  },
});

const sortHeadAfterImportMap = (): Plugin => ({
  apply: "build",
  enforce: "post",
  name: "sort-head-tags",
  generateBundle: {
    handler(_options, bundle) {
      const page = bundle["index.html"];

      if (page?.type === "asset") {
        page.source = sortHead(Buffer.from(page.source).toString());
      }
    },
    order: "post",
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, "");

  const otlpTarget =
    env.VITE_OTEL_EXPORTER_OTLP_ENDPOINT ?? "http://127.0.0.1:4318";

  return {
    envPrefix: ["VITE_", "PORTLESS_"],
    plugins: [
      tanstackDevtools(),
      devtoolsJson(),
      tailwindcss(),
      tanstackRouter({
        autoCodeSplitting: true,
        routesDirectory: "./src/app/routes",
        generatedRouteTree: "./src/app/routeTree.gen.ts",
      }),
      react({ compiler: true }),
      optimizeLocales.vite({ locales: [...locales] }),
      Unhead(),
      visualizer({
        filename: "html/visualizer-stats.html",
      }) satisfies PluginOption,
      serveDevServiceWorker(),
      copyIndexHtmlToNotFoundPage(),
      VitePWA({
        strategies: "injectManifest",
        srcDir: "src/app",
        filename: "sw.ts",
        registerType: "prompt",
        injectRegister: false,
        includeManifestIcons: false,
        pwaAssets: {
          config: true,
          disabled: false,
          htmlPreset: "2023",
          includeHtmlHeadLinks: false,
          injectThemeColor: false,
          overrideManifestIcons: true,
        },
        manifest: {
          background_color: "#ffffff",
          description: "Bulletproof React.js 19 Template",
          display: "standalone",
          display_override: ["window-controls-overlay"],
          file_handlers: [
            {
              accept: {
                "text/plain": [".txt"],
              },
              action: "/",
            },
          ],
          handle_links: "preferred",
          icons: [
            {
              sizes: "64x64",
              src: "pwa-64x64.png",
              type: "image/png",
            },
            {
              sizes: "192x192",
              src: "pwa-192x192.png",
              type: "image/png",
            },
            {
              sizes: "384x384",
              src: "pwa-384x384.png",
              type: "image/png",
            },
            {
              sizes: "512x512",
              src: "pwa-512x512.png",
              type: "image/png",
            },
            {
              sizes: "1024x1024",
              src: "pwa-1024x1024.png",
              type: "image/png",
            },
            {
              purpose: "maskable",
              sizes: "192x192",
              src: "maskable-icon-192x192.png",
              type: "image/png",
            },
            {
              purpose: "maskable",
              sizes: "384x384",
              src: "maskable-icon-384x384.png",
              type: "image/png",
            },
            {
              purpose: "maskable",
              sizes: "512x512",
              src: "maskable-icon-512x512.png",
              type: "image/png",
            },
            {
              purpose: "maskable",
              sizes: "1024x1024",
              src: "maskable-icon-1024x1024.png",
              type: "image/png",
            },
          ],
          name: "@workspace/spa",
          orientation: "any",
          screenshots: [
            {
              form_factor: "wide",
              sizes: "1280x720",
              src: "screenshot-wide.png",
              type: "image/png",
            },
            {
              form_factor: "narrow",
              sizes: "750x1334",
              src: "screenshot-narrow.png",
              type: "image/png",
            },
          ],
          share_target: {
            action: "/",
            method: "GET",
            params: {
              text: "text",
              title: "title",
              url: "url",
            },
          },
          short_name: "@workspace/spa",
          shortcuts: [
            {
              description: "Open the home page",
              name: "Home",
              short_name: "Home",
              url: "/",
            },
            {
              description: "Sign in to your account",
              name: "Login",
              short_name: "Login",
              url: "/login",
            },
          ],
          theme_color: "#ffffff",
        },
        injectManifest: {
          globIgnores: ["importmap.json"],
          globPatterns: [
            "**/*.{html,css,js,json,txt,ico,svg,jpg,png,webp,woff,woff2,ttf,eot,otf,wasm}",
          ],
        },
        devOptions: {
          enabled: process.env.NODE_ENV === "development",
          navigateFallback: "index.html",
          suppressWarnings: true,
          type: "module",
        },
      }),
      sortHeadAfterImportMap(),
    ],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
        cn: "tailwind-variants/merge",
      },
    },
    build: {
      chunkImportMap: true,
      rolldownOptions: {
        experimental: {
          lazyBarrel: true,
        },
        output: {
          codeSplitting: {
            groups: [
              {
                name: "vendor",
                tags: ["$initial"],
                test: /[\\/]node_modules[\\/]/u,
              },
            ],
          },
        },
      },
    },
    optimizeDeps: {
      include: ["workbox-precaching", "workbox-routing", "workbox-window"],
    },
    server: {
      port: 3001,
      forwardConsole: true,
      proxy: {
        "/v1/logs": {
          changeOrigin: true,
          target: otlpTarget,
        },
        "/v1/metrics": {
          changeOrigin: true,
          target: otlpTarget,
        },
        "/v1/traces": {
          changeOrigin: true,
          target: otlpTarget,
        },
        "/v1/sessionEvents": {
          changeOrigin: true,
          target: otlpTarget,
        },
        "/v1/sessionReplays": {
          changeOrigin: true,
          target: otlpTarget,
        },
      },
    },
  };
});
