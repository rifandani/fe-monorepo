import type { ESTree } from "@oxlint/plugins";

export const elementName = (node: ESTree.JSXElement): string => {
  const { name } = node.openingElement;

  return name.type === "JSXIdentifier" ? name.name : "";
};

export const findAttribute = (
  node: ESTree.JSXElement,
  attributeName: string
): ESTree.JSXAttribute | undefined =>
  node.openingElement.attributes.find(
    (attribute): attribute is ESTree.JSXAttribute =>
      attribute.type === "JSXAttribute" &&
      attribute.name.type === "JSXIdentifier" &&
      attribute.name.name === attributeName
  );

export const ownerElement = (
  node: ESTree.Node
): ESTree.JSXElement | undefined =>
  node.type === "JSXAttribute" &&
  node.parent.type === "JSXOpeningElement" &&
  node.parent.parent.type === "JSXElement"
    ? node.parent.parent
    : undefined;
