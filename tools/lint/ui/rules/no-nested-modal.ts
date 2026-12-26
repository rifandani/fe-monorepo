import { defineRule } from "@oxlint/plugins";

import { ancestorsOf } from "../ancestors.ts";
import { elementName } from "../jsx.ts";
import { isModalRoot, isOverlayContent } from "../overlays.ts";

export const noNestedModal = defineRule({
  meta: {
    type: "suggestion",
    docs: { description: "Ban a modal inside a modal." },
    messages: {
      nested:
        "`{{inner}}` opens a modal from inside `{{outer}}`. Fix: show the next step in the same modal, or close the first modal before the second one opens.",
    },
  },
  create(context) {
    return {
      JSXElement(node) {
        const inner = elementName(node);

        if (!isModalRoot(inner)) {
          return;
        }

        const outer = ancestorsOf(node)
          .filter((ancestor) => ancestor.type === "JSXElement")
          .map(elementName)
          .find(isOverlayContent);

        if (outer !== undefined) {
          context.report({ data: { inner, outer }, messageId: "nested", node });
        }
      },
    };
  },
});
