import { PDFDocument, rgb } from "pdf-lib";
export const groups = ["cut", "fold"];
const license = "CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/";
export function svg(g, preview = false) {
  let { x, y, width: w, height: h } = g,
    m = preview ? 8 : 1;
  let points = (p) => p.map(([x, y]) => x + "," + y).join(" ");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 2 * m}mm" height="${h + 2 * m}mm" viewBox="${x - m} ${y - m} ${w + 2 * m} ${h + 2 * m}"><metadata>${license}</metadata>
 ${preview ? g.faces.map((p) => '<polygon fill="#e1e9ff" points="' + points(p) + '"/>').join("") : ""}
 ${groups.map((id, i) => `<g id="${id}" fill="none" stroke="${i ? "#4363ed" : "#152451"}" stroke-width="${preview ? 0.65 : 0.2}" ${i ? 'stroke-dasharray="3 2"' : ""}><path d="${g[id].map((p) => "M" + points(p)).join(" ")}"/></g>`).join("")}</svg>`;
}
export function dxf(g) {
  const data = [
    999,
    license,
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
        id,
        62,
        i ? 5 : 7,
        100,
        "AcDbLine",
        10,
        a - g.x,
        20,
        g.y + g.height - b,
        30,
        0,
        11,
        c - g.x,
        21,
        g.y + g.height - d,
        31,
        0,
      ),
    ),
  );
  return data.concat(0, "ENDSEC", 0, "EOF", "").join("\r\n");
}
export function sheet(g, type) {
  let w = g.width + 14,
    h = g.height + 14;
  if (type === "Libre") return [w, h];
  let [a, b] = { A4: [210, 297], A3: [297, 420], Carta: [215.9, 279.4] }[type];
  if (w > h) [a, b] = [b, a];
  return w <= a && h <= b ? [a, b] : null;
}
export async function pdf(g, [w, h]) {
  const doc = await PDFDocument.create(),
    u = 72 / 25.4,
    page = doc.addPage([w * u, h * u]);
  doc.setSubject(license);
  const point = ([x, y]) => ({
    x: (x - g.x + (w - g.width) / 2) * u,
    y: (h - (y - g.y + (h - g.height) / 2)) * u,
  });
  groups.forEach((id, i) =>
    g[id].forEach(([a, b]) =>
      page.drawLine({
        start: point(a),
        end: point(b),
        thickness: 0.2 * u,
        color: i ? rgb(0.2, 0.35, 0.9) : rgb(0, 0, 0),
        dashArray: i ? [3 * u, 2 * u] : undefined,
      }),
    ),
  );
  return doc.save();
}
