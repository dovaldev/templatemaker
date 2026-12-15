import { join, move } from "./drawing.js";

// Preserve the order of the assembly guide and never rescale the cut lines.
// Try both page orientations, starting a fresh row before the next sheet.
export function packedSheets(parts, width, height) {
  function pack(w, h) {
    const result = [];
    let row = [],
      x = 0,
      y = 0,
      tall = 0;
    for (const p of parts) {
      if (p.width > w - 14 || p.height > h - 14) return null;
      if (x + p.width > w - 14) {
        x = 0;
        y += tall + 4;
        tall = 0;
      }
      if (y + p.height > h - 14) {
        result.push(join(row));
        row = [];
        x = y = tall = 0;
      }
      row.push(move(p, x, y));
      x += p.width + 4;
      tall = Math.max(tall, p.height);
    }
    if (row.length) result.push(join(row));
    const sizes = result.map(() => [w, h]);
    sizes.drawings = result;
    return sizes;
  }
  return [pack(width, height), pack(height, width)]
    .filter(Boolean)
    .sort((a, b) => a.length - b.length)[0];
}
