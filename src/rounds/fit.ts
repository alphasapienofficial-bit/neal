// A font size small enough that the longest word of a title fits on one line (titles wrap between
// words, never inside one). Unbounded is a wide face: about 0.74 of the size per letter.
export function fitSize(text: string, width: number, max: number, perChar = 0.74) {
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => w.length));
  return Math.max(10, Math.min(max, Math.floor(width / (longest * perChar))));
}
