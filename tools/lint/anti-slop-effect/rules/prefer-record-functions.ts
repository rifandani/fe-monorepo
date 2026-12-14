import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const arrayStepNames = new Set(["filter", "flatMap", "map"]);

const isObjectCall = (node: ESTree.Node, name: string): boolean =>
  node.type === "CallExpression" &&
  node.callee.type === "MemberExpression" &&
  !node.callee.computed &&
  node.callee.object.type === "Identifier" &&
  node.callee.object.name === "Object" &&
  node.callee.property.type === "Identifier" &&
  node.callee.property.name === name;

const arrayStepOf = (node: ESTree.Node): ESTree.Node | undefined => {
  if (
    node.type !== "CallExpression" ||
    node.callee.type !== "MemberExpression" ||
    node.callee.computed ||
    node.callee.property.type !== "Identifier" ||
    !arrayStepNames.has(node.callee.property.name)
  ) {
    return undefined;
  }

  return node.callee.object;
};

const transformsEntries = (node: ESTree.Node | undefined): boolean => {
  let receiver = node === undefined ? undefined : arrayStepOf(node);

  while (receiver !== undefined) {
    if (isObjectCall(receiver, "entries")) {
      return true;
    }

    receiver = arrayStepOf(receiver);
  }

  return false;
};

export const preferRecordFunctionsRule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Use Effect `Record` functions instead of an `Object.entries` round trip that maps or filters the entries.",
    },
    messages: {
      preferRecord:
        "This rebuilds a record through `Object.entries` and `Object.fromEntries`. A reader must read each step to see that it is a record function. Fix: use `Record.map`, `Record.mapEntries`, `Record.filter` or `Record.filterMap` from Effect.",
    },
  },
  createOnce(context) {
    return {
      CallExpression(node) {
        if (
          !isObjectCall(node, "fromEntries") ||
          !transformsEntries(node.arguments[0])
        ) {
          return;
        }

        context.report({ node, messageId: "preferRecord" });
      },
    };
  },
});
