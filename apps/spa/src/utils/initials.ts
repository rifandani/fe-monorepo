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

  if (words.length === 1) {
    return graphemes(words.join("")).slice(0, 2).join("").toUpperCase();
  }

  const firstAndLastWords = [...words.slice(0, 1), ...words.slice(1).slice(-1)];

  return firstAndLastWords
    .map((word) => graphemes(word).slice(0, 1).join(""))
    .join("")
    .toUpperCase();
};
