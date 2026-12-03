const graphemeSegmenter = new Intl.Segmenter(undefined, {
  granularity: "grapheme",
});

const nameSuffixes = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv"]);

const graphemes = (text: string): string[] =>
  Array.from(graphemeSegmenter.segment(text), ({ segment }) => segment);

export const initialsOf = (name: string): string => {
  const words = name
    .trim()
    .split(/\s+/u)
    .filter((word) => word !== "" && !nameSuffixes.has(word.toLowerCase()));

  const first = words.at(0);
  const last = words.at(-1);

  if (first === undefined || last === undefined) {
    return "";
  }

  if (words.length === 1) {
    return graphemes(first).slice(0, 2).join("").toUpperCase();
  }

  return `${graphemes(first)[0] ?? ""}${graphemes(last)[0] ?? ""}`.toUpperCase();
};
