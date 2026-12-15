import { piece, regular, add, seq } from "./drawing.js";
import { requireFit } from "./packaging.js";

// Original stationery patterns, in millimetres. Generated designs are CC0.
export const stationery = {
  botella: [
    "Colgador de botella",
    [62, 92, 32],
    "Recorta el círculo, dobla el cuello a 90° y deslízalo sobre la botella. Deja unos milímetros de holgura para el tapón.",
    ["Ancho", "Largo frontal", "Orificio"],
  ],
  faja: [
    "Faja para tarro",
    [64, 48, 9],
    "Rodea el cuerpo cilíndrico con la tira. Usa la banda final como solape y pégala por detrás.",
    ["Diámetro", "Alto", "Solape"],
  ],
  mesa: [
    "Tarjeta de mesa",
    [90, 46, 32],
    "Marca las tres líneas. Forma un prisma triangular con la base corta y pega la pestaña bajo la base.",
    ["Ancho", "Cara inclinada", "Fondo"],
  ],
  album: [
    "Miniálbum acordeón",
    [43, 64, 6],
    "Alterna pliegues de montaña y valle. Cierra el acordeón y pega las fotografías dejando libres los pliegues.",
    ["Ancho de página", "Alto", "Páginas"],
  ],
  bolsillo: [
    "Bolsillo de álbum",
    [86, 64, 9],
    "Dobla las tres pestañas hacia atrás y pega solo esas pestañas al álbum. La muesca superior permite sacar una tarjeta.",
    ["Ancho", "Alto", "Pestaña"],
  ],
  esquinas: [
    "Esquineras para fotos",
    [28, 5],
    "Pliega los dos bordes rectos y pega las pestañas por debajo de la foto, sobre la página. Deja libre la diagonal para deslizar la foto.",
    ["Lado", "Pestaña"],
  ],
};
export function makeStationery(k, [w, h, d], { relief = 0 } = {}) {
  const p = piece();
  if (k === "botella") {
    requireFit(
      d <= w * 0.8,
      "Deja un margen alrededor del orificio. Aumenta el ancho o reduce el diámetro.",
    );
    const bevel = w * 0.14;
    p.face([
      [0, 0],
      [0, -w + bevel],
      [bevel, -w],
      [w - bevel, -w],
      [w, -w + bevel],
      [w, 0],
    ]);
    p.hole(regular(128, d / 2).map((v) => add(v, [w / 2, -w / 2])));
    p.face([
      [0, 0],
      [w, 0],
      [w, h],
      [w / 2, h * 0.85],
      [0, h],
    ]);
  } else if (k === "faja") {
    const circumference = Math.PI * w;
    requireFit(
      d < circumference / 2,
      "El solape debe ser menor que la mitad del perímetro.",
    );
    p.rect(0, 0, circumference, h);
    p.flap(
      [circumference, 0],
      [circumference, h],
      d,
      Math.min(h * 0.42, Math.min(d, h) * 0.15 + relief),
    );
  } else if (k === "mesa") {
    requireFit(
      d < 2 * h,
      "El fondo debe ser menor que la suma de las caras inclinadas.",
    );
    p.rect(0, 0, w, d);
    p.rect(0, d, w, h);
    p.rect(0, d + h, w, h);
    p.flap(
      [w, d + 2 * h],
      [0, d + 2 * h],
      Math.min(d * 0.45, 10),
      Math.min(w * 0.42, Math.min(w, h) * 0.12 + relief),
    );
  } else if (k === "album") {
    for (let i = 0; i < d; i++) p.rect(i * w, 0, w, h);
    const g = p.end();
    g.reverse = g.fold.filter((_, i) => i % 2 === 1);
    return [g];
  } else if (k === "bolsillo") {
    requireFit(
      d < Math.min(w, h) / 2,
      "Reduce la pestaña para que los bordes no se monten.",
    );
    const r = Math.min(w * 0.16, h * 0.3);
    p.face([
      [0, 0],
      ...seq(49, (i) => [
        w / 2 - r * Math.cos((i * Math.PI) / 48),
        r * Math.sin((i * Math.PI) / 48),
      ]),
      [w, 0],
      [w, h],
      [0, h],
    ]);
    const tab = Math.min(d + relief, (d + Math.min(w, h) * 0.5) * 0.5);
    // Mitred corners keep the glued flaps apart on the back of the pocket.
    p.flap([0, h], [0, 0], tab, tab);
    p.flap([w, 0], [w, h], tab, tab);
    p.flap([w, h], [0, h], tab, tab);
  } else if (k === "esquinas") {
    requireFit(h < w * 0.45, "Reduce la pestaña a menos del 45 % del lado.");
    return seq(4, () => {
      const f = piece(),
        tab = Math.min(h + relief, w * 0.46);
      f.face([
        [0, 0],
        [w, 0],
        [0, w],
      ]);
      f.flap([0, 0], [w, 0], tab, tab);
      f.flap([0, w], [0, 0], tab, tab);
      return f.end();
    });
  } else return;
  return [p.end()];
}
