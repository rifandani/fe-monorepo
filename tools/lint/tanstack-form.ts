import { definePlugin, defineRule } from "@oxlint/plugins";
import type { ESTree, SourceCode } from "@oxlint/plugins";

import { findProperty, unwrapExpression } from "./ast.ts";
import {
  binding,
  inlineValue,
  isCallback,
  keyName,
  memberName,
} from "./landmines/syntax.ts";

const FORM_FACTORIES = new Set([
  "FormApi",
  "formOptions",
  "useAppForm",
  "useForm",
]);

const isFormFactory = (callee: ESTree.Expression): boolean => {
  const expression = unwrapExpression(callee);

  return expression.type === "Identifier"
    ? FORM_FACTORIES.has(expression.name)
    : expression.type === "MemberExpression" &&
        FORM_FACTORIES.has(memberName(expression) ?? "");
};

const submitHandler = (
  source: SourceCode,
  node: ESTree.CallExpression | ESTree.NewExpression
): ESTree.Node | undefined => {
  const [options] = node.arguments;

  if (
    !isFormFactory(node.callee) ||
    options === undefined ||
    options.type === "SpreadElement"
  ) {
    return undefined;
  }

  const object = unwrapExpression(options);

  if (object.type !== "ObjectExpression") {
    return undefined;
  }

  const handler = inlineValue(source, findProperty(object, "onSubmit")?.value);

  return isCallback(handler) ? handler : undefined;
};

const destructuredName = (
  source: SourceCode,
  identifier: ESTree.Node,
  name: string
): string => {
  const declarator = binding(source, identifier, name)?.defs[0]?.node;

  if (
    declarator?.type !== "VariableDeclarator" ||
    declarator.id.type !== "ObjectPattern"
  ) {
    return name;
  }

  const property = declarator.id.properties.find(
    (candidate) =>
      candidate.type === "Property" &&
      candidate.value.type === "Identifier" &&
      candidate.value.name === name
  );

  return (property && keyName(property)) ?? name;
};

const calledName = (
  source: SourceCode,
  node: ESTree.CallExpression
): string | undefined => {
  const callee = unwrapExpression(node.callee);

  if (callee.type === "MemberExpression") {
    return memberName(callee);
  }

  return callee.type === "Identifier"
    ? destructuredName(source, callee, callee.name)
    : undefined;
};

const isInside = (node: ESTree.Node, ancestor: ESTree.Node): boolean =>
  node === ancestor ||
  (node.parent !== null && isInside(node.parent, ancestor));

const enclosingCallback = (node: ESTree.Node): ESTree.Node | null =>
  node.parent === null || isCallback(node.parent)
    ? node.parent
    : enclosingCallback(node.parent);

const DISCARDING_PARENTS = new Set([
  "BlockStatement",
  "ExpressionStatement",
  "UnaryExpression",
]);

const settlesCallback = (node: ESTree.Node): boolean =>
  node.type === "AwaitExpression" || node.type === "ReturnStatement";

const readsOfVariable = (
  source: SourceCode,
  node: ESTree.Node
): readonly ESTree.Node[] | undefined =>
  node.type === "VariableDeclarator" && node.id.type === "Identifier"
    ? (binding(source, node, node.id.name)?.references ?? [])
        .map(({ identifier }) => identifier)
        .filter((identifier) => identifier !== node.id)
    : undefined;

const isWaitedFor = (
  source: SourceCode,
  node: ESTree.Node,
  handler: ESTree.Node,
  seen: ReadonlySet<ESTree.Node> = new Set()
): boolean => {
  const { parent } = node;

  if (
    parent === null ||
    seen.has(parent) ||
    DISCARDING_PARENTS.has(parent.type)
  ) {
    return false;
  }

  const owner = settlesCallback(parent) ? enclosingCallback(parent) : parent;
  const next = readsOfVariable(source, parent) ?? [owner ?? handler];

  return next.some(
    (candidate) =>
      candidate === handler ||
      isWaitedFor(source, candidate, handler, new Set([...seen, parent]))
  );
};

export const submitAwaitsMutation = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Require a TanStack Form onSubmit to wait for the mutation that it starts, so that isSubmitting is true until the server answers.",
    },
    messages: {
      notAwaited:
        "The form `onSubmit` does not wait for this mutation. `isSubmitting` then becomes false before the server answers, the submit button stays enabled, and a second click sends a second request. Fix: make `onSubmit` async and use `await Promise.allSettled([mutation.mutateAsync(value)])`. The `onError` of `withRetrySafety` shows the failure (see ADR-0012).",
    },
  },
  create(context) {
    const source = context.sourceCode;
    const handlers: ESTree.Node[] = [];

    const mutationCalls: {
      readonly name: "mutate" | "mutateAsync";
      readonly node: ESTree.CallExpression;
    }[] = [];

    const collectHandler = (
      node: ESTree.CallExpression | ESTree.NewExpression
    ) => {
      const handler = submitHandler(source, node);

      if (handler !== undefined) {
        handlers.push(handler);
      }
    };

    return {
      CallExpression(node) {
        collectHandler(node);

        const name = calledName(source, node);

        if (name === "mutate" || name === "mutateAsync") {
          mutationCalls.push({ name, node });
        }
      },
      NewExpression: collectHandler,
      "Program:exit"() {
        for (const { name, node } of mutationCalls) {
          const handler = handlers.find((candidate) =>
            isInside(node, candidate)
          );

          if (
            handler !== undefined &&
            (name === "mutate" || !isWaitedFor(source, node, handler))
          ) {
            context.report({ messageId: "notAwaited", node });
          }
        }
      },
    };
  },
});

export default definePlugin({
  meta: { name: "tanstack-form" },
  rules: { "submit-awaits-mutation": submitAwaitsMutation },
});
