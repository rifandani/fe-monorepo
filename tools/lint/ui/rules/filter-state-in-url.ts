import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const VIEW_STATE =
  /^(?:active|current|selected)?(?:filters?|page|query|search|searchterm|sort|sortby|sortorder|tab)$/iu;

const isUseState = (node: ESTree.Expression | null): boolean => {
  if (node?.type !== "CallExpression") {
    return false;
  }

  const { callee } = node;

  return callee.type === "MemberExpression"
    ? callee.property.type === "Identifier" &&
        callee.property.name === "useState"
    : callee.type === "Identifier" && callee.name === "useState";
};

export const filterStateInUrl = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Ban `useState` for a tab, filter, search, sort or page. Keep it in the URL.",
    },
    messages: {
      localViewState:
        "`{{name}}` is lost on a refresh, and a person cannot share the view. Fix: keep it in the search params of the route (`validateSearch`, `useSearch`, `useNavigate`).",
    },
  },
  create(context) {
    return {
      VariableDeclarator(node) {
        if (node.id.type !== "ArrayPattern" || !isUseState(node.init)) {
          return;
        }

        const [state] = node.id.elements;

        if (state?.type === "Identifier" && VIEW_STATE.test(state.name)) {
          context.report({
            data: { name: state.name },
            messageId: "localViewState",
            node: state,
          });
        }
      },
    };
  },
});
