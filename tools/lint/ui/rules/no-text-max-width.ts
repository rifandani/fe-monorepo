import { defineRule } from "@oxlint/plugins";

import { classOwner, classTokens, onText } from "../class-names.ts";
import { elementName, ownerElement } from "../jsx.ts";

const TEXT_ELEMENT = /^(?:Heading|Text|h[1-6]|label|li|p|span)$/u;
const MAX_WIDTH = /^max-w-(?!full$|none$)/u;

export const noTextMaxWidth = defineRule({
  meta: {
    type: "suggestion",
    docs: { description: "Ban a max width on a text element." },
    messages: {
      maxWidth:
        "Text must use the width of its container. Fix: remove the `max-w-*` class. If a short form or a card needs a limit, put it on the container.",
    },
  },
  create(context) {
    return onText((node) => {
      const owner = classOwner(node);
      const element = owner && ownerElement(owner);

      if (
        element &&
        TEXT_ELEMENT.test(elementName(element)) &&
        classTokens(node).some(({ base }) => MAX_WIDTH.test(base))
      ) {
        context.report({ messageId: "maxWidth", node });
      }
    });
  },
});
