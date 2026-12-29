/**
 * Font size for a fixed text box: unchanged up to `fitsChars` characters,
 * then reduced so longer names (up to the order form's limit) stay inside the design.
 */
export function fitFontSize(size, text, fitsChars) {
  const longest = Math.max(0, ...String(text || "").split("\n").map((line) => line.trim().length));
  if (longest <= fitsChars) return size;
  return Math.round(((size * fitsChars) / longest) * 10) / 10;
}
