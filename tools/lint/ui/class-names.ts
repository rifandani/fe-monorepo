import type { ESTree } from "@oxlint/plugins";
import { Predicate } from "effect";

import { ancestorsOf } from "./ancestors.ts";

const CLASS_HELPERS = new Set(["clsx", "cn", "cx", "tv", "twJoin", "twMerge"]);

const CLASS_NAME = /class(?:es|names?)?$/iu;
const TOKEN_SEGMENT = /(?:[^:[(]|\[[^\]]*\]|\([^)]*\))+/gu;

const ACCENT_COLOR =
  /^(?:amber|blue|chart|cyan|danger|destructive|emerald|fuchsia|green|indigo|info|lime|orange|pink|primary|purple|red|rose|sky|success|teal|violet|warning|yellow)(?:$|[-/])/u;

export type TextNode = ESTree.StringLiteral | ESTree.TemplateElement;

interface ClassToken {
  readonly base: string;
  readonly variants: readonly string[];
}

const toToken = (text: string): ClassToken => {
  const segments = text.match(TOKEN_SEGMENT) ?? [];

  return {
    base: (segments.at(-1) ?? "").replaceAll("!", ""),
    variants: segments.slice(0, -1),
  };
};

export const isAccentColor = (color: string): boolean =>
  ACCENT_COLOR.test(color);

export const textOf = (node: TextNode): string =>
  node.type === "Literal" ? node.value : node.value.raw;

export const classTokens = (node: TextNode): readonly ClassToken[] =>
  textOf(node).split(/\s+/u).filter(Boolean).map(toToken);

const isClassAttribute = (node: ESTree.JSXAttribute): boolean =>
  node.name.type === "JSXIdentifier" && CLASS_NAME.test(node.name.name);

const isClassHelperCall = (node: ESTree.Node): boolean =>
  node.type === "CallExpression" &&
  node.callee.type === "Identifier" &&
  CLASS_HELPERS.has(node.callee.name);

const isClassVariable = (node: ESTree.Node): boolean =>
  node.type === "VariableDeclarator" &&
  node.id.type === "Identifier" &&
  CLASS_NAME.test(node.id.name);

export const classOwner = (node: ESTree.Node): ESTree.Node | undefined => {
  let owner: ESTree.Node | undefined;

  for (const ancestor of ancestorsOf(node)) {
    if (ancestor.type === "JSXAttribute") {
      return isClassAttribute(ancestor) ? ancestor : owner;
    }

    if (ancestor.type === "JSXElement" || ancestor.type === "JSXFragment") {
      return owner;
    }

    if (isClassHelperCall(ancestor) || isClassVariable(ancestor)) {
      owner = ancestor;
    }
  }

  return owner;
};

type LiteralNode =
  | ESTree.BigIntLiteral
  | ESTree.BooleanLiteral
  | ESTree.NullLiteral
  | ESTree.NumericLiteral
  | ESTree.RegExpLiteral
  | ESTree.StringLiteral;

const isStringLiteral = (node: LiteralNode): node is ESTree.StringLiteral =>
  Predicate.isString(node.value);

export const onText = (visit: (node: TextNode) => void) => ({
  Literal(node: LiteralNode) {
    if (isStringLiteral(node)) {
      visit(node);
    }
  },
  TemplateElement(node: ESTree.TemplateElement) {
    visit(node);
  },
});
