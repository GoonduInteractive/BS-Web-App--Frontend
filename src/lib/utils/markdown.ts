// Decap's rich-text editor writes blank lines as U+2028 plus a trailing `\`, then lines that are just `\`.
// Turn those into real blank lines before splitting. A lone `\` between two lines of text is a real break and stays.
export function splitBlocks(text: string): string[] {
  const normalised = text
    .replace(/\r\n/g, "\n")
    .replace(/[\u2028\u2029]/g, "\n")
    .replace(/^[ \t]*\\[ \t]*$/gm, "")
    .replace(/[ \t]*\\[ \t]*\n(?=[ \t]*\n)/g, "\n");
  return normalised
    .split(/\n[ \t]*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
}
