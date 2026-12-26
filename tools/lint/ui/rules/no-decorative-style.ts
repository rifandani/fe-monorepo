import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  classOwner,
  classTokens,
  isAccentColor,
  onText,
  textOf,
} from "../class-names.ts";

const GRADIENT_CLASS = /^bg-(?:conic|gradient|linear|radial)(?:$|-)/u;
const GRADIENT_CSS = /-gradient\(/u;
const GRADIENT_ELEMENT = /^(?:linear|radial)gradient$/iu;
const ATTENTION_CLASS = /^animate-(?:bounce|ping|pulse)$/u;
const SHADOW_CLASS = /^(?:drop-|text-)?shadow-(?<color>.+)$/u;
const UPPERCASE_CSS = /text-transform:\s*uppercase/u;

type StyleKind = "allCaps" | "attention" | "glow" | "gradient";

const classKind = (base: string): StyleKind | undefined => {
  if (base === "uppercase") {
    return "allCaps";
  }

  if (GRADIENT_CLASS.test(base)) {
    return "gradient";
  }

  if (ATTENTION_CLASS.test(base)) {
    return "attention";
  }

  const shadowColor = SHADOW_CLASS.exec(base)?.groups?.color;

  return shadowColor !== undefined && isAccentColor(shadowColor)
    ? "glow"
    : undefined;
};

const cssKind = (text: string): StyleKind | undefined => {
  if (GRADIENT_CSS.test(text)) {
    return "gradient";
  }

  return UPPERCASE_CSS.test(text) ? "allCaps" : undefined;
};

const isUppercaseStyle = (
  key: ESTree.PropertyKey,
  value: ESTree.Node
): boolean =>
  key.type === "Identifier" &&
  key.name === "textTransform" &&
  value.type === "Literal" &&
  value.value === "uppercase";

export const noDecorativeStyle = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Ban gradients, colored shadows, attention animations and all caps in UI code.",
    },
    messages: {
      allCaps:
        "All caps is hard to read and makes an eyebrow label. Fix: use sentence case, and build hierarchy with type size and weight.",
      attention:
        "An attention animation pulls the eye to content that did not change. Fix: remove it. For loading, use the shared `Skeleton` or `Loader`.",
      glow: "A colored shadow is a decorative glow. Fix: use a neutral shadow token, or no shadow.",
      gradient:
        "A gradient is decoration. Fix: use a solid color token, and use color only for meaning.",
    },
  },
  create(context) {
    return {
      ...onText((node) => {
        const css = cssKind(textOf(node));

        const kinds = new Set(css === undefined ? [] : [css]);

        if (classOwner(node) !== undefined) {
          for (const { base } of classTokens(node)) {
            const kind = classKind(base);

            if (kind !== undefined) {
              kinds.add(kind);
            }
          }
        }

        for (const messageId of kinds) {
          context.report({ messageId, node });
        }
      }),
      JSXOpeningElement(node) {
        if (
          node.name.type === "JSXIdentifier" &&
          GRADIENT_ELEMENT.test(node.name.name)
        ) {
          context.report({ messageId: "gradient", node });
        }
      },
      Property(node) {
        if (isUppercaseStyle(node.key, node.value)) {
          context.report({ messageId: "allCaps", node });
        }
      },
    };
  },
});
