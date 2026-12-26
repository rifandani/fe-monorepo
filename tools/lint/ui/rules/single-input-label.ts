import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { elementName, findAttribute } from "../jsx.ts";

const INPUT_ELEMENT = /(?:input|select|selecttrigger|textarea)$/iu;

const isJsxElement = (node: ESTree.Node): node is ESTree.JSXElement =>
  node.type === "JSXElement";

export const singleInputLabel = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Ban `aria-label` on a field that has a visible `Label`.",
    },
    messages: {
      twoLabels:
        "This field has a visible `Label` and an `aria-label`. Fix: remove the `aria-label`. React Aria connects the `Label` to the input.",
    },
  },
  create(context) {
    return {
      JSXElement(node) {
        const children = node.children.filter(isJsxElement);

        if (!children.some((child) => elementName(child) === "Label")) {
          return;
        }

        const inputs = children.filter((child) =>
          INPUT_ELEMENT.test(elementName(child))
        );

        for (const field of [node, ...inputs]) {
          const ariaLabel = findAttribute(field, "aria-label");

          if (ariaLabel !== undefined) {
            context.report({ messageId: "twoLabels", node: ariaLabel });
          }
        }
      },
    };
  },
});
