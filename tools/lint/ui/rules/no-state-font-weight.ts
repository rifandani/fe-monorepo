import { defineRule } from "@oxlint/plugins";
import type { ESTree, SourceCode } from "@oxlint/plugins";

import { ancestorsOf } from "../ancestors.ts";
import type { TextNode } from "../class-names.ts";
import { classOwner, classTokens, onText } from "../class-names.ts";

const FONT_WEIGHT =
  /^font-(?:black|bold|extrabold|extralight|light|medium|normal|semibold|thin)$/u;

const STATE =
  /(?:active|checked|current|expanded|focus|hover|open|pressed|selected)/iu;

const isStateBranch = (
  source: SourceCode,
  parent: ESTree.Node,
  child: ESTree.Node
): boolean => {
  if (parent.type === "ConditionalExpression") {
    return parent.test !== child && STATE.test(source.getText(parent.test));
  }

  return (
    parent.type === "LogicalExpression" &&
    parent.right === child &&
    STATE.test(source.getText(parent.left))
  );
};

const isInStateBranch = (
  source: SourceCode,
  node: TextNode,
  owner: ESTree.Node
): boolean => {
  const ancestors = ancestorsOf(node);
  const inside = ancestors.slice(0, ancestors.indexOf(owner));
  let child: ESTree.Node = node;

  for (const parent of inside) {
    if (isStateBranch(source, parent, child)) {
      return true;
    }

    child = parent;
  }

  return false;
};

export const noStateFontWeight = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Ban a font weight that changes with hover, selection or another state.",
    },
    messages: {
      weight:
        "A font weight that changes with state changes the text width and moves the layout. Fix: keep one weight, and show the state with a color or background token.",
    },
  },
  create(context) {
    return onText((node) => {
      const weights = classTokens(node).filter(({ base }) =>
        FONT_WEIGHT.test(base)
      );

      if (weights.length === 0) {
        return;
      }

      const owner = classOwner(node);

      if (owner === undefined) {
        return;
      }

      if (
        weights.some(({ variants }) =>
          variants.some((variant) => STATE.test(variant))
        ) ||
        isInStateBranch(context.sourceCode, node, owner)
      ) {
        context.report({ messageId: "weight", node });
      }
    });
  },
});
