import { fc, it } from "@fast-check/vitest";
import { describe, expect } from "vitest";

import { checkHead, sortHead } from "./head-core.ts";

const page = (...tags: string[]): string =>
  [
    "<!doctype html>",
    "<html>",
    "  <head>",
    ...tags.map((tag) => `    ${tag}`),
    "  </head>",
    "  <body></body>",
    "</html>",
  ].join("\n");

const viewport =
  '<meta name="viewport" content="width=device-width, initial-scale=1">';

const linesOf = (html: string): string[] => html.split("\n").toSorted();

const messagesOf = (html: string): string =>
  checkHead(html)
    .map((problem) => problem.message)
    .join("\n");

const validTags = [
  '<meta charset="UTF-8">',
  viewport,
  '<meta name="color-scheme" content="light dark">',
  "<title>Home</title>",
  '<link rel="preconnect" href="https://fonts.googleapis.com">',
  '<script async src="/analytics.js"></script>',
  '<link rel="stylesheet" href="/app.css">',
  '<link rel="modulepreload" href="/chunk.js">',
  '<script type="module" src="/app.js"></script>',
  '<link rel="prefetch" href="/login.js">',
  '<meta name="description" content="Home page">',
  '<link rel="icon" href="/favicon.ico">',
];

describe("checkHead", () => {
  it("should accept a head in the capo order", () => {
    const html = page(
      '<meta charset="UTF-8">',
      viewport,
      '<meta name="color-scheme" content="light dark">',
      "<title>Home</title>",
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
      '<link rel="stylesheet" href="/app.css">',
      '<script type="module" src="/app.js"></script>',
      '<meta name="description" content="Home page">'
    );

    expect(checkHead(html)).toEqual([]);
  });

  it("should give the line of a stylesheet that comes after the module script", () => {
    const html = page(
      viewport,
      "<title>Home</title>",
      '<script type="module" src="/app.js"></script>',
      '<link rel="stylesheet" href="/app.css">'
    );

    expect(checkHead(html)).toEqual([
      {
        line: 7,
        message: "SYNC_STYLES element should come before DEFER_SCRIPT element",
      },
    ]);
  });

  it("should reject a color-scheme meta that comes after the title", () => {
    const html = page(
      viewport,
      "<title>Home</title>",
      '<meta name="color-scheme" content="light dark">'
    );

    expect(checkHead(html)).toEqual([
      { line: 6, message: "META element should come before TITLE element" },
    ]);
  });

  it("should reject a head with two titles", () => {
    const html = page(viewport, "<title>Home</title>", "<title>Login</title>");

    expect(messagesOf(html)).toContain("title");
  });

  it("should reject a charset that ends after the first 1024 bytes", () => {
    const html = page(
      `<meta name="viewport" content="width=device-width" data-pad="${"é".repeat(600)}">`,
      '<meta charset="UTF-8">',
      "<title>Home</title>"
    );

    expect(messagesOf(html)).toContain("first 1024 bytes");
  });

  it("should reject a meta tag with a content security policy", () => {
    const html = page(
      `<meta http-equiv="Content-Security-Policy" content="default-src 'self'">`,
      viewport,
      "<title>Home</title>"
    );

    expect(messagesOf(html)).toContain("CSP");
  });

  it("should reject an element that closes the head early", () => {
    const html = page(
      "<title>Home</title>",
      "<div></div>",
      '<link rel="stylesheet" href="/app.css">'
    );

    expect(messagesOf(html)).toContain("closes it early");
  });

  it("should reject a document with no head tag", () => {
    expect(checkHead("<p>Hello</p>")).toEqual([
      { line: 1, message: "the document has no <head> tag" },
    ]);
  });
});

describe("sortHead", () => {
  it("should move the tags that the bundler adds at the end, and keep each comment with its tag", () => {
    const html = page(
      '<meta charset="UTF-8">',
      "<title>Home</title>",
      "<!-- social --><meta property='og:title' content='Home'>",
      '<script type="module" src="/app.js"></script>',
      '<link rel="stylesheet" href="/app.css">',
      "<!-- end -->"
    );

    expect(sortHead(html)).toBe(
      page(
        '<meta charset="UTF-8">',
        "<title>Home</title>",
        '<link rel="stylesheet" href="/app.css">',
        '<script type="module" src="/app.js"></script>',
        "<!-- social --><meta property='og:title' content='Home'>",
        "<!-- end -->"
      )
    );
  });

  it("should not change a document whose head closes early", () => {
    const html = page("<div></div>", "<title>Home</title>");

    expect(sortHead(html)).toBe(html);
  });

  it.prop([fc.shuffledSubarray(validTags, { minLength: validTags.length })])(
    "should always give a head that passes the check, with the same tags",
    (tags) => {
      const sorted = sortHead(page(...tags));

      expect(checkHead(sorted)).toEqual([]);
      expect(linesOf(sorted)).toEqual(linesOf(page(...tags)));
    }
  );
});
