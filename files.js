import { packedSheets } from "./packing.js";
import { tr } from "./locale.js";
import {
  PDFDocument,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  rectangle,
  clip,
  endPath,
} from "pdf-lib";
export const groups = ["cut", "fold"];
const license = "CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/";
function backwards(g, edge) {
  return (g.reverse || []).some((e) =>
    e.every(([x, y]) => edge.some(([u, v]) => Math.hypot(u - x, v - y) < 1e-5)),
  );
}
// Normalize the last decimals so that different Math implementations
// produce the same coordinates and contour joins in vector downloads.
const mm = (n) => +n.toFixed(6);
export function svg(g, preview = false) {
  let { x, y, width: w, height: h } = g,
    m = preview ? 8 : 1;
  let points = (p) => p.map(([x, y]) => mm(x) + "," + mm(y)).join(" ");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${mm(w + 2 * m)}mm" height="${mm(h + 2 * m)}mm" viewBox="${mm(x - m)} ${mm(y - m)} ${mm(w + 2 * m)} ${mm(h + 2 * m)}"><metadata>${license}</metadata>${g.stockLabel ? "<desc>" + g.stockLabel + "</desc>" : ""}
 ${preview ? g.faces.map((p) => '<polygon fill="#e1e9ff" points="' + points(p) + '"/>').join("") : ""}
 ${groups
   .map(
     (id, i) =>
       `<g id="${id}" fill="none" stroke="${i ? "#4363ed" : "#152451"}" stroke-width="${preview ? Math.max(w, h) / 340 : 0.2}" ${i ? 'stroke-dasharray="3 2"' : ""}><path d="${g[
         id
       ]
         .filter((p) => !i || !backwards(g, p))
         .map((p, j, all) =>
           j > 0 && points([all[j - 1][1]]) === points([p[0]])
             ? "L" + points([p[1]])
             : "M" + points(p),
         )
         .join(" ")}"/></g>`,
   )
   .join("")}
 ${g.reverse?.length ? `<path fill="none" stroke="#cf5a14" stroke-width="${preview ? Math.max(w, h) / 280 : 0.26}" stroke-dasharray="2 1" d="${g.reverse.map((p) => "M" + points(p)).join("")}"/>` : ""}
 ${preview ? (g.marks || []).map((m) => `<text x="${m.at[0]}" y="${m.at[1] + m.size * 0.35}" font-size="${m.size}" text-anchor="middle">${m.label}</text>`).join("") : ""}</svg>`.replace(
    /\n +\n/g,
    "\n",
  );
}
export function dxf(g) {
  const data = [
    999,
    license,
    ...(g.stockLabel ? [999, g.stockLabel] : []),
    0,
    "SECTION",
    2,
    "HEADER",
    9,
    "$ACADVER",
    1,
    "AC1015",
    9,
    "$INSUNITS",
    70,
    4,
    0,
    "ENDSEC",
    0,
    "SECTION",
    2,
    "ENTITIES",
  ];
  groups.forEach((id, i) =>
    g[id].forEach(([[a, b], [c, d]]) =>
      data.push(
        0,
        "LINE",
        100,
        "AcDbEntity",
        8,
        i &&
          backwards(g, [
            [a, b],
            [c, d],
          ])
          ? "reverse"
          : id,
        62,
        i ? 5 : 7,
        100,
        "AcDbLine",
        10,
        mm(a - g.x),
        20,
        mm(g.y + g.height - b),
        30,
        0,
        11,
        mm(c - g.x),
        21,
        mm(g.y + g.height - d),
        31,
        0,
      ),
    ),
  );
  return data.concat(0, "ENDSEC", 0, "EOF", "").join("\r\n");
}
export function sheet(g, type) {
  if (g.sheets) {
    const sizes = g.sheets.map((p) => sheet(p, type));
    if (!sizes.every(Boolean)) return null;
    if (type === "Mosaico A4")
      return {
        tiles: sizes.flatMap((s, i) => s.tiles.map((tile) => [...tile, i])),
      };
    sizes.drawings = g.sheets;
    return sizes;
  }
  if (g.splitStock && type !== "Mosaico A4") {
    const sizes = g.parts.map((p) => sheet(p, type));
    return sizes.every(Boolean) ? sizes : null;
  }
  let w = g.width + 14,
    h = g.height + 14;
  if (type === "Mosaico A4") {
    const cols = Math.ceil((g.width + 2) / 186),
      rows = Math.ceil((g.height + 2) / 272);
    if (cols * rows > 120) return null;
    return {
      tiles: Array.from({ length: cols * rows }, (_, i) => [
        i % cols,
        Math.floor(i / cols),
      ]),
    };
  }
  if (type === "Libre") return [w, h];
  let [a, b] = { A4: [210, 297], A3: [297, 420], Carta: [215.9, 279.4] }[type];
  if (w > h) [a, b] = [b, a];
  if (!g.separate && w <= a && h <= b) return [a, b];
  if (g.parts?.[0]?.rig && g.parts.length > 1) {
    // Group three numbered drawers above their sleeves on landscape sheets.
    let parts = g.parts;
    if (g.drawerPairs) {
      parts = [];
      for (let i = 0; i < g.parts.length; i += 6)
        for (const j of [0, 2, 4, 1, 3, 5]) parts.push(g.parts[i + j]);
    }
    const packed = packedSheets(parts, a, b);
    if (packed) return packed;
  }
  if (g.parts?.every((p) => sheet(p, type)))
    return g.parts.map((p) => sheet(p, type));
  return null;
}
export async function pdf(model, size) {
  const doc = await PDFDocument.create(),
    u = 72 / 25.4;
  const multiple = Array.isArray(size[0]);
  const draw = (g, [w, h], tile) => {
    const page = doc.addPage([w * u, h * u]);
    doc.setSubject(license);
    const label = g.stockLabel ?? model.stockLabel;
    if (label)
      page.drawText(label, {
        x: 7 * u,
        y: (h - 5) * u,
        size: Math.min(8, ((w - 14) * u) / (label.length * 0.65)),
      });
    if (tile) {
      const [col, row] = tile;
      page.drawText(
        tr("Pliega   /   CC0   /   Fila ", "Pliega   /   CC0   /   Row ") +
          (row + 1) +
          tr("   Columna ", "   Column ") +
          (col + 1) +
          "   /   100 %",
        { x: 12 * u, y: 8 * u, size: 8 },
      );
      page.drawRectangle({
        x: 12 * u,
        y: 12.5 * u,
        width: 186 * u,
        height: 272 * u,
        borderColor: rgb(0.7, 0.7, 0.7),
        borderWidth: 0.4,
      });
      page.pushOperators(
        pushGraphicsState(),
        rectangle(12 * u, 12.5 * u, 186 * u, 272 * u),
        clip(),
        endPath(),
      );
    }
    const point = ([x, y]) => ({
      x: (x - g.x + (tile ? 13 - tile[0] * 186 : (w - g.width) / 2)) * u,
      y:
        (h - (y - g.y + (tile ? 13.5 - tile[1] * 272 : (h - g.height) / 2))) *
        u,
    });
    let last,
      phase = 0;
    groups.forEach((id, i) =>
      g[id].forEach(([a, b]) => {
        if (!i || !last || last[0] !== a[0] || last[1] !== a[1]) phase = 0;
        page.drawLine({
          start: point(a),
          end: point(b),
          thickness: 0.2 * u,
          color:
            i && backwards(g, [a, b])
              ? rgb(0.82, 0.31, 0.06)
              : i
                ? rgb(0.2, 0.35, 0.9)
                : rgb(0, 0, 0),
          dashArray: i ? [3 * u, 2 * u] : undefined,
          dashPhase: i ? phase * u : 0,
        });
        last = i ? b : null;
        phase = (phase + Math.hypot(a[0] - b[0], a[1] - b[1])) % 5;
      }),
    );
    for (const m of g.marks || []) {
      const pos = point(m.at);
      page.drawText(m.label, {
        x: pos.x - m.label.length * m.size * u * 0.28,
        y: pos.y - m.size * u * 0.35,
        size: m.size * u,
      });
    }
    if (tile) page.pushOperators(popGraphicsState());
  };
  if (size.tiles)
    for (const tile of size.tiles)
      draw(model.sheets?.[tile[2]] ?? model, [210, 297], tile);
  else if (multiple)
    (size.drawings || model.parts).forEach((g, i) => draw(g, size[i]));
  else draw(model, size);
  return doc.save();
}
