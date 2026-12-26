import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";
import { Schema } from "effect";

import { ancestorsOf } from "../ancestors.ts";
import { onText, textOf } from "../class-names.ts";

const SEPARATOR = /(?:^|\s)[|·•‧](?:\s|$)/u;
const SYMBOL = /[§¶†‡※★☆◆◇❖✦✧]/u;
const EMOJI = /\p{Emoji_Presentation}|\u{FE0F}/u;
const PADDED_NUMBER = /^\s*0\d\.?\s*$/u;

const VISIBLE_ATTRIBUTES = new Set([
  "alt",
  "aria-description",
  "aria-label",
  "description",
  "label",
  "placeholder",
  "supportingText",
  "title",
]);

const PASS_THROUGH = new Set([
  "BinaryExpression",
  "ConditionalExpression",
  "JSXExpressionContainer",
  "LogicalExpression",
  "ParenthesizedExpression",
  "TemplateLiteral",
]);

const problemsOf = (text: string) => {
  const checks = [
    { messageId: "separator", pattern: SEPARATOR },
    { messageId: "symbol", pattern: SYMBOL },
    { messageId: "emoji", pattern: EMOJI },
    { messageId: "paddedNumber", pattern: PADDED_NUMBER },
  ];

  return checks.filter(({ pattern }) => pattern.test(text));
};

const isVisibleParent = (node: ESTree.Node): boolean =>
  node.type === "JSXElement" ||
  node.type === "JSXFragment" ||
  (node.type === "JSXAttribute" &&
    node.name.type === "JSXIdentifier" &&
    VISIBLE_ATTRIBUTES.has(node.name.name));

const isVisibleText = (node: ESTree.Node): boolean => {
  const owner = ancestorsOf(node).find(({ type }) => !PASS_THROUGH.has(type));

  return owner !== undefined && isVisibleParent(owner);
};

const decodeOptions = Schema.decodeUnknownSync(
  Schema.Tuple([
    Schema.optionalKey(
      Schema.Struct({ everyString: Schema.optionalKey(Schema.Boolean) })
    ),
  ])
);

export const plainCopy = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Ban separator characters, decorative symbols, emoji and zero-padded numbers in visible copy.",
    },
    messages: {
      emoji:
        "An emoji looks different on each platform. Fix: remove it, or use an icon from the icon set of the app.",
      paddedNumber:
        "A zero-padded number is decoration. Fix: remove it, or use an ordered list.",
      separator:
        "A separator character joins two facts in one line. Fix: put each fact in its own element, with a gap between them.",
      symbol: "This symbol is decoration. Fix: remove it.",
    },
    schema: [
      {
        type: "object",
        properties: { everyString: { type: "boolean" } },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ everyString: false }],
  },
  create(context) {
    const [options] = decodeOptions(context.options);
    const everyString = options?.everyString ?? false;

    const check = (node: ESTree.Node, text: string) => {
      for (const { messageId } of problemsOf(text)) {
        context.report({ messageId, node });
      }
    };

    return {
      ...onText((node) => {
        if (everyString || isVisibleText(node)) {
          check(node, textOf(node));
        }
      }),
      JSXText(node) {
        check(node, node.value);
      },
    };
  },
});
