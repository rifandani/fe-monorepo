import {
  AdapterInterface,
  analyzeHead,
  checkOrdering,
  ElementWeights,
} from "@rviscomi/capo.js";
import { parse, serializeOuter } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

type ChildNode = DefaultTreeAdapterTypes.ChildNode;

type Element = DefaultTreeAdapterTypes.Element;

type ParentNode = DefaultTreeAdapterTypes.ParentNode;

interface HeadProblem {
  readonly line: number;
  readonly message: string;
}

const isElement = (node: ChildNode | ParentNode): node is Element =>
  "tagName" in node;

const elementsOf = (node: ParentNode): Element[] =>
  node.childNodes.filter(isElement);

const endOffsetOf = (element: Element): number | undefined =>
  element.sourceCodeLocation?.endOffset;

const attributeOf = (element: Element, name: string): string | undefined =>
  element.attrs.find((attribute) => attribute.name === name)?.value;

const parse5Adapter = (html: string): AdapterInterface =>
  Object.assign(new AdapterInterface(), {
    isElement: (node: ChildNode) => isElement(node),
    getTagName: (element: Element) => element.tagName,
    getAttribute: (element: Element, name: string) =>
      attributeOf(element, name.toLowerCase()) ?? null,
    hasAttribute: (element: Element, name: string) =>
      attributeOf(element, name.toLowerCase()) !== undefined,
    getAttributeNames: (element: Element) =>
      element.attrs.map((attribute) => attribute.name),
    getTextContent: (element: Element) =>
      element.childNodes
        .map((child) => ("value" in child ? child.value : ""))
        .join(""),
    getChildren: (element: Element) => elementsOf(element),
    getParent: (element: Element) =>
      element.parentNode !== null && isElement(element.parentNode)
        ? element.parentNode
        : null,
    getSiblings: (element: Element) =>
      element.parentNode === null
        ? []
        : elementsOf(element.parentNode).filter((child) => child !== element),
    getLocation: () => null,
    getCharacterPosition: (element: Element) => {
      const endOffset = endOffsetOf(element);

      return endOffset === undefined
        ? null
        : Buffer.byteLength(html.slice(0, endOffset));
    },
    stringify: (element: Element) => serializeOuter(element),
  });

const findHead = (html: string): Element | undefined => {
  const root = elementsOf(parse(html, { sourceCodeLocationInfo: true })).at(0);

  return root && elementsOf(root).find((child) => child.tagName === "head");
};

const weightOf = (element: Element, capoWeight: number): number =>
  element.tagName === "meta" &&
  attributeOf(element, "name")?.toLowerCase() === "color-scheme"
    ? (ElementWeights.META ?? capoWeight)
    : capoWeight;

const analyze = (html: string, head: Element) => {
  const analysis = analyzeHead(head, parse5Adapter(html));

  return {
    ...analysis,
    weights: analysis.weights.map(
      ({ element, weight }: { element: Element; weight: number }) => ({
        element,
        weight: weightOf(element, weight),
      })
    ),
  };
};

const lineOf = (element: Element | undefined): number =>
  element?.sourceCodeLocation?.startLine ?? 1;

export const checkHead = (html: string): readonly HeadProblem[] => {
  const head = findHead(html);

  if (!head?.sourceCodeLocation?.startTag) {
    return [{ line: 1, message: "the document has no <head> tag" }];
  }

  if (!head.sourceCodeLocation.endTag) {
    return [
      {
        line: lineOf(head),
        message:
          "an element that is not valid in <head> closes it early, so the browser moves the rest to <body>",
      },
    ];
  }

  const analysis = analyze(html, head);

  return [
    ...checkOrdering(analysis.weights).map(
      ({
        nextElement,
        message,
      }: {
        nextElement: Element;
        message: string;
      }) => ({
        line: lineOf(nextElement),
        message,
      })
    ),
    ...analysis.validationWarnings.map(
      ({ element, warning }: { element?: Element; warning: string }) => ({
        line: lineOf(element ?? head),
        message: warning,
      })
    ),
    ...analysis.customValidations.flatMap(
      ({ element, warnings }: { element: Element; warnings: string[] }) =>
        warnings.map((message) => ({ line: lineOf(element), message }))
    ),
  ];
};

export const sortHead = (html: string): string => {
  const head = findHead(html);
  const { startTag, endTag } = head?.sourceCodeLocation ?? {};

  if (!head || !startTag || !endTag) {
    return html;
  }

  const { weights } = analyze(html, head);

  const ends = weights.map(
    ({ element }) => endOffsetOf(element) ?? startTag.endOffset
  );

  const sorted = weights
    .map(({ weight }, index) => ({
      source: html.slice(ends[index - 1] ?? startTag.endOffset, ends[index]),
      weight,
    }))
    .toSorted((left, right) => right.weight - left.weight)
    .map((tag) => tag.source);

  const trailing = html.slice(
    ends.at(-1) ?? startTag.endOffset,
    endTag.startOffset
  );

  const lines = [...sorted, trailing].flatMap((source) =>
    source.trim() === "" ? [] : [`\n    ${source.trim()}`]
  );

  return [
    html.slice(0, startTag.endOffset),
    ...lines,
    "\n  ",
    html.slice(endTag.startOffset),
  ].join("");
};
