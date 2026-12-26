import type { ESTree } from "@oxlint/plugins";

export const ancestorsOf = (node: ESTree.Node): readonly ESTree.Node[] => {
  const ancestors: ESTree.Node[] = [];
  let current = node.parent;

  while (current) {
    ancestors.push(current);
    current = current.parent;
  }

  return ancestors;
};
