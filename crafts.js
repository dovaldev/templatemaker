// Original CC0 nets. Shared edges become scores, separate edges use tape.
import { box, piece, regular, add } from "./drawing.js";
export const crafts = {
  casita: [
    "Casita de papel",
    [50, 42, 40, 18],
    "Recorta la puerta y las ventanas. Dobla las nueve pestañas hacia dentro. Pega las cuatro esquinas por dentro. Pega el primer faldón a dos pestañas inclinadas y cierra el segundo sobre las otras dos y la pestaña de la cumbrera.",
    ["Ancho", "Fondo", "Alto", "Tejado"],
  ],
  castillo: [
    "Torre de castillo",
    [44, 44, 68],
    "Recorta las almenas y ventanas. Levanta los cuatro muros y pega las cuatro pestañas por dentro. Combina varias torres para formar un castillo.",
    ["Ancho", "Fondo", "Alto"],
  ],
  libro: [
    "Caja libro",
    [68, 96, 18],
    "Forma la bandeja y pega las cuatro pestañas por dentro. Usa el lateral largo como lomo y abate la cubierta sin pegarla.",
    ["Ancho", "Fondo", "Alto"],
  ],
  diario: [
    "Cubierta de junk journal",
    [85, 120, 14],
    "Recorta los tres orificios del lomo y dobla las tapas. Sujeta las páginas dobladas con hilo por los tres orificios.",
    ["Ancho", "Alto", "Fondo"],
  ],
  vitrina: [
    "Marco con profundidad",
    [95, 70, 20],
    "Fija una imagen al fondo, levanta las paredes y pega las cuatro pestañas por dentro. Abate los cuatro bordes biselados hacia dentro y únelos por detrás.",
    ["Ancho", "Fondo", "Alto"],
  ],
};
export function craft(k, [w, d, h, r], { relief = 0, tabDepth } = {}) {
  if (!Object.hasOwn(crafts, k)) return null;
  const p = piece();
  if (k === "diario") {
    p.rect(0, 0, h, d);
    p.rect(-w, 0, w, d);
    p.rect(h, 0, w, d);
    for (const y of [0.15, 0.5, 0.85])
      p.hole(
        regular(24, Math.min(1.5, h * 0.1, d * 0.05)).map((v) =>
          add(v, [h / 2, y * d]),
        ),
      );
    return [p.end()];
  }
  const base = box(0, 0, w, d);
  p.face(base);
  const tabs = [];
  let ridge;
  const depth = tabDepth ?? Math.min(7, h * 0.18, d * 0.16, w * 0.15);
  for (let i = 0; i < 4; i++) {
    const a = base[i],
      b = base[(i + 1) % 4],
      len = i % 2 ? d : w;
    const at = (x, y) => [
      a[0] + ((b[0] - a[0]) * x + (b[1] - a[1]) * y) / len,
      a[1] + ((b[1] - a[1]) * x - (b[0] - a[0]) * y) / len,
    ];
    const opening = (x, y, dx, dy) =>
      p.hole(box(x * len, y * h, dx * len, dy * h).map(([u, v]) => at(u, v)));
    if (k === "casita" && i % 2 === 0) {
      const gable = [a, at(0, h), at(w / 2, h + r), at(w, h), b];
      p.face(gable);
      for (let j = 0; j < 4; j++) tabs.push([gable[j], gable[j + 1]]);
      if (i === 2) opening(0.35, 0.05, 0.3, 0.58);
      else opening(0.32, 0.33, 0.36, 0.38);
    } else if (k === "castillo") {
      const top = [a];
      for (let n = 0; n < 7; n++) {
        const y = h * (n % 2 ? 0.86 : 1);
        top.push(at((len * n) / 7, y), at((len * (n + 1)) / 7, y));
      }
      p.face([...top, b]);
      if (i % 2 === 0) tabs.push([a, top[1]], [top.at(-1), b]);
      for (const x of [0.23, 0.64]) opening(x, 0.42, 0.13, 0.28);
    } else {
      const [c, e] = p.flap(a, b, h);
      if (k === "casita") {
        opening(0.25, 0.32, 0.5, 0.43);
        const top = p.flap(c, e, Math.hypot(w / 2, r));
        if (i === 1) ridge = top;
      }
      if (i % 2 === 0) tabs.push([a, c], [e, b]);
      if (k === "libro" && i === 3) p.flap(c, e, w);
      if (k === "vitrina") {
        const rim = Math.min(w, d, h) * 0.3;
        p.flap(c, e, rim, rim);
      }
    }
  }
  for (const [a, b] of tabs) {
    // Leave a positive free edge even on very short gable slopes.
    const inset = depth + Math.min(depth * 0.6, relief);
    p.flap(
      a,
      b,
      depth,
      k === "casita"
        ? Math.min(inset, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.46)
        : inset,
    );
  }
  if (ridge)
    p.flap(...ridge, depth, depth * 1.25 + Math.min(depth * 0.6, relief));
  return [p.end()];
}
