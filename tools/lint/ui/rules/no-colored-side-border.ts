import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  classOwner,
  classTokens,
  isAccentColor,
  onText,
  textOf,
} from "../class-names.ts";

const SIDE_BORDER = /^border-[elrs](?:-(?:\d+|\[.+\]))?$/u;
const BORDER_COLOR = /^border-(?:[elrs]-)?(?<color>[a-z].*)$/u;
const BACKGROUND_COLOR = /^bg-(?<color>[a-z].*)$/u;
const RAIL_WIDTH = /^w-(?:px|0\.5|1|\[[1-4]px\])$/u;
const RAIL_SIDE = /^(?:end|left|right|start)-0$/u;
const INSET_STRIPE = /^inset[\s_]+-?[1-9]\d*px[\s_]+0(?:px)?[\s_]+0(?:px)?/u;
const INSET_STRIPE_CLASS = /^shadow-\[(?<shadow>.+)\]$/u;

const hasAccent = (bases: readonly string[], pattern: RegExp): boolean =>
  bases.some((base) => isAccentColor(pattern.exec(base)?.groups?.color ?? ""));

const isSideStripe = (bases: readonly string[]): boolean => {
  const hasColoredBorder =
    bases.some((base) => SIDE_BORDER.test(base)) &&
    hasAccent(bases, BORDER_COLOR);

  const hasColoredRail =
    bases.includes("inset-y-0") &&
    bases.some((base) => RAIL_WIDTH.test(base)) &&
    bases.some((base) => RAIL_SIDE.test(base)) &&
    hasAccent(bases, BACKGROUND_COLOR);

  const hasInsetShadow = bases.some((base) =>
    INSET_STRIPE.test(INSET_STRIPE_CLASS.exec(base)?.groups?.shadow ?? "")
  );

  return hasColoredBorder || hasColoredRail || hasInsetShadow;
};

export const noColoredSideBorder = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Ban a colored stripe on one side of an element: a side border, a thin rail or an inset shadow.",
    },
    messages: {
      stripe:
        "A colored stripe on one side is a decorative accent. Fix: show the state with a background token (for example `bg-primary-subtle`) or with text.",
    },
  },
  create(context) {
    const basesByOwner = new Map<ESTree.Node, string[]>();

    return {
      ...onText((node) => {
        if (INSET_STRIPE.test(textOf(node))) {
          context.report({ messageId: "stripe", node });
        }

        const owner = classOwner(node);

        if (owner === undefined) {
          return;
        }

        const bases = basesByOwner.get(owner) ?? [];

        bases.push(...classTokens(node).map(({ base }) => base));
        basesByOwner.set(owner, bases);
      }),
      "Program:exit"() {
        for (const [node, bases] of basesByOwner) {
          if (isSideStripe(bases)) {
            context.report({ messageId: "stripe", node });
          }
        }
      },
    };
  },
});
