import { defineRule } from "@oxlint/plugins";

import { classOwner, classTokens, onText } from "../class-names.ts";
import { elementName, ownerElement } from "../jsx.ts";

const CODE_ELEMENTS = new Set([
  "Code",
  "Keyboard",
  "code",
  "kbd",
  "pre",
  "samp",
]);

export const monoForCodeOnly = defineRule({
  meta: {
    type: "suggestion",
    docs: { description: "Allow `font-mono` only on an element for code." },
    messages: {
      mono: "Monospace is only for literal machine text (code, a command, an ID). Fix: remove `font-mono`, or put the machine text in `<code>`, `<kbd>`, `<pre>` or `<samp>`.",
    },
  },
  create(context) {
    return onText((node) => {
      const owner = classOwner(node);
      const element = owner && ownerElement(owner);

      if (
        element &&
        !CODE_ELEMENTS.has(elementName(element)) &&
        classTokens(node).some(({ base }) => base === "font-mono")
      ) {
        context.report({ messageId: "mono", node });
      }
    });
  },
});
