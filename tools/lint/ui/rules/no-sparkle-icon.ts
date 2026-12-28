import { defineRule } from "@oxlint/plugins";

import { onText, textOf } from "../class-names.ts";

const SPARKLE_NAME = /sparkle/iu;
const SPARKLE_SYMBOL = /^(?:.*\/)?sparkles?(?:[._-][\w.-]*)?$/iu;

export const noSparkleIcon = defineRule({
  meta: {
    type: "suggestion",
    docs: { description: "Ban sparkle icons." },
    messages: {
      sparkle:
        "A sparkle icon does not tell what the control does. Fix: use an icon that matches the meaning.",
    },
  },
  create(context) {
    return {
      ...onText((node) => {
        if (SPARKLE_SYMBOL.test(textOf(node))) {
          context.report({ messageId: "sparkle", node });
        }
      }),
      ImportSpecifier(node) {
        if (
          node.imported.type === "Identifier" &&
          SPARKLE_NAME.test(node.imported.name)
        ) {
          context.report({ messageId: "sparkle", node });
        }
      },
    };
  },
});
