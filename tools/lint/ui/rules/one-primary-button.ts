import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { elementName, findAttribute } from "../jsx.ts";
import { isOverlayContent } from "../overlays.ts";

type JsxNode = ESTree.JSXElement | ESTree.JSXFragment;

const isDefaultOr = (
  node: ESTree.JSXElement,
  attributeName: string,
  filled: string
): boolean => {
  const attribute = findAttribute(node, attributeName);

  return (
    attribute === undefined ||
    (attribute.value?.type === "Literal" && attribute.value.value === filled)
  );
};

const isPrimaryButton = (node: ESTree.JSXElement): boolean =>
  elementName(node) === "Button" &&
  isDefaultOr(node, "intent", "primary") &&
  isDefaultOr(node, "variant", "filled");

const childrenOf = (node: JsxNode): number => {
  let total = 0;

  for (const child of node.children) {
    total += primaryButtons(child);
  }

  return total;
};

const primaryButtons = (node: ESTree.Node): number => {
  if (node.type === "JSXElement") {
    return isOverlayContent(elementName(node))
      ? 0
      : childrenOf(node) + Number(isPrimaryButton(node));
  }

  if (node.type === "JSXFragment") {
    return childrenOf(node);
  }

  if (
    node.type === "JSXExpressionContainer" ||
    node.type === "ParenthesizedExpression"
  ) {
    return primaryButtons(node.expression);
  }

  if (node.type === "ConditionalExpression") {
    return Math.max(
      primaryButtons(node.consequent),
      primaryButtons(node.alternate)
    );
  }

  return node.type === "LogicalExpression" ? primaryButtons(node.right) : 0;
};

const NESTING = new Set([
  "ConditionalExpression",
  "JSXExpressionContainer",
  "LogicalExpression",
  "ParenthesizedExpression",
]);

const isInsideJsx = (node: ESTree.Node): boolean => {
  let { parent } = node;

  while (parent && NESTING.has(parent.type)) {
    ({ parent } = parent);
  }

  return parent?.type === "JSXElement" || parent?.type === "JSXFragment";
};

export const onePrimaryButton = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Allow one filled primary `Button` in the JSX of a view.",
    },
    messages: {
      manyPrimary:
        "This view has {{total}} filled primary buttons, so no action is the main one. Fix: keep one, and give the others `intent` (spa) or `variant` (expo) with a quieter value.",
    },
  },
  create(context) {
    const check = (node: JsxNode) => {
      const total = childrenOf(node);

      if (total > 1) {
        context.report({
          data: { total: String(total) },
          messageId: "manyPrimary",
          node,
        });
      }
    };

    return {
      JSXElement(node) {
        if (isOverlayContent(elementName(node)) || !isInsideJsx(node)) {
          check(node);
        }
      },
      JSXFragment(node) {
        if (!isInsideJsx(node)) {
          check(node);
        }
      },
    };
  },
});
