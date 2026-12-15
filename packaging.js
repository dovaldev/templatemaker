import { piece, strip, box, seq, regular, add, dist, tau } from "./drawing.js";
export function requireFit(ok, message) {
  if (!ok) throw new RangeError(message);
}
export function flat(points) {
  const p = piece();
  p.face(points);
  return p.end();
}
export function wall(base, h, tabs = true, relief = 0) {
  const p = piece(relief);
  p.face(base);
  base.forEach((a, i) => {
    const b = base[(i + 1) % base.length];
    const [c, d] = p.flap(a, b, h);
    if (tabs) {
      const depth = Math.min(
        6,
        dist(a, b) * 0.22,
        h * 0.2,
        h * 0.2 * Math.tan(tau / Math.max(5, base.length)),
      );
      p.flap(d, b, depth, Math.min(h * 0.4, h * 0.23 + relief));
    }
  });
  return p.end();
}
function carton(k, [w, d, h, t], relief) {
  const p = piece(relief),
    bag = k === "bolsa",
    milk = k === "leche",
    gable = k === "asa",
    curve = k === "curva";
  const roof = milk || gable,
    top = roof ? Math.hypot(d / 2, t) : bag ? t : 0;
  const rim = gable
    ? Math.min(17, w * 0.38)
    : milk
      ? Math.min(10, w * 0.25)
      : 0;
  const body = h + top + rim;
  let x = 0;
  const widths = [w, d, w, d],
    offsets = [0, w, w + d, 2 * w + d, 2 * (w + d)];
  // Bowed scores move the front/rear boundaries in opposite directions.
  const rail = (i) =>
    curve
      ? seq(49, (j) => [
          offsets[i] + (i % 2 ? 1 : -1) * t * Math.sin((Math.PI * j) / 48),
          (h * j) / 48,
        ])
      : [
          [offsets[i], -top - rim],
          [offsets[i], h],
        ];
  if (curve)
    requireFit(
      Math.abs(t) * 2 < Math.min(w, d) * 0.75,
      "Reduce la curvatura para dejar espacio entre pliegues.",
    );
  if (bag)
    requireFit(h > d / 2, "La altura debe superar medio fondo para el fuelle.");
  for (const [i, a] of widths.entries()) {
    const side = i % 2 === 1;
    const left = rail(i),
      right = rail(i + 1);
    const thumb =
      !roof && !bag && i === 2
        ? seq(21, (j) => [
            x + a / 2 + Math.min(a, h) * 0.12 * Math.cos((Math.PI * j) / 20),
            Math.min(a, h) * 0.12 * Math.sin((Math.PI * j) / 20),
          ])
        : [];
    p.face([...left, ...right.reverse(), ...thumb]);
    if (roof || bag) {
      p.line([x, 0], [x + a, 0]);
      if (roof) p.line([x, -top], [x + a, -top]);
      if (side) {
        const mid = x + a / 2;
        if (roof) {
          p.line([x, 0], [mid, -a / 2]);
          p.line([x + a, 0], [mid, -a / 2]);
          p.line([mid, -a / 2], [mid, -top - rim]);
        } else {
          p.line([mid, -top], [mid, h - a / 2]);
          p.line([mid, h - a / 2], [x, h]);
          p.line([mid, h - a / 2], [x + a, h]);
        }
      }
      if (gable) {
        const r = rim * 0.19,
          cx = x + a / 2,
          cy = -top - rim / 2;
        if (!side) p.hole(regular(32, r).map((v) => add(v, [cx, cy])));
        else
          (p.hole(
            regular(32, Math.min(a * 0.12, r)).map((v) =>
              add(v, [cx - a / 4, cy]),
            ),
          ),
            p.hole(
              regular(32, Math.min(a * 0.12, r)).map((v) =>
                add(v, [cx + a / 4, cy]),
              ),
            ));
      }
      const flap = side ? Math.min(w, d) * 0.45 : d * 0.62;
      p.flap([x + a, h], [x, h], flap, Math.min(a, flap) * 0.06);
    } else {
      for (const s of [-1, 1]) {
        const y = s === -1 ? 0 : h;
        if (side)
          p.flap(
            [x, y],
            [x + a, y],
            -s * Math.min(w, d) * 0.42,
            Math.min(w, d) * 0.09,
          );
        else if ((s === -1 && i === 0) || (s === 1 && i === 2)) {
          const [c, e] = p.flap([x, y], [x + a, y], -s * d);
          p.flap(
            c,
            e,
            -s * Math.min(curve ? h * 0.24 : t, h * 0.4),
            Math.min(w, h) * 0.1,
          );
        }
      }
    }
    x += a;
  }
  if (curve) {
    const edge = rail(4),
      v = Math.min(7, h * 0.17, w * 0.2);
    p.face([
      ...edge,
      ...edge
        .slice()
        .reverse()
        .map(([a, b]) => [a + v, b]),
    ]);
  } else p.tab([x, -top - rim], [x, h], Math.min(7, w * 0.3, body * 0.2));
  return p.end();
}
function pillow([w, h, t, notch], relief) {
  requireFit(
    t * 2 < h && t < w * 0.55,
    "Reduce el arco por debajo de la mitad del largo y del 55 % del ancho.",
  );
  const p = piece(relief);
  for (const x of [0, w]) {
    requireFit(
      notch < Math.min(w * 0.5, t * 2),
      "La muesca debe ser menor que medio ancho y dos veces el arco.",
    );
    const arc = (y, s) =>
      seq(97, (j) => {
        const u = (w * j) / 96;
        const inset =
          x === 0 && y === h && s === 1
            ? Math.sqrt(Math.max(0, (notch / 2) ** 2 - (u - w / 2) ** 2))
            : 0;
        return [x + u, y + s * t * Math.sin((Math.PI * j) / 96) - inset];
      });
    p.face([...arc(0, -1), ...arc(h, 1).reverse()]);
    for (const a of [arc(0, 1), arc(h, -1)])
      for (let i = 1; i < a.length; i++) p.line(a[i - 1], a[i]);
  }
  p.tab([2 * w, 0], [2 * w, h], w * 0.25);
  return p.end();
}
function tray(k, [w, d, h, a, b], relief) {
  const p = piece(relief);
  p.rect(0, 0, w, d);
  if (k === "expositor") {
    requireFit(a < h, "El frontal debe ser más bajo que la trasera.");
    p.rect(0, -h, w, h);
    p.rect(0, d, w, a);
    for (const x of [0, w]) {
      const s = x ? 1 : -1;
      p.face([
        [x, 0],
        [x + s * h, 0],
        [x + s * a, d],
        [x, d],
      ]);
      p.tab([Math.min(x, x + s * h), 0], [Math.max(x, x + s * h), 0], w * 0.24);
      p.tab([Math.max(x, x + s * a), d], [Math.min(x, x + s * a), d], w * 0.24);
    }
  } else if (k === "encajable" || k === "trapecio") {
    const dx = k === "encajable" ? h * Math.tan((a * tau) / 360) : (a - w) / 2;
    const dy = k === "encajable" ? dx : (b - d) / 2;
    requireFit(
      Math.min(dx, dy) >= 0,
      "Las medidas superiores deben ser al menos iguales a las de la base.",
    );
    const L = Math.hypot(h, dy),
      R = Math.hypot(h, dx);
    p.flap([0, 0], [w, 0], L, -dx);
    p.flap([w, d], [0, d], L, -dx);
    p.flap([0, d], [0, 0], R, -dy);
    p.flap([w, 0], [w, d], R, -dy);
    if (k === "trapecio") {
      p.rect(-dx, -L - b, a, b);
      p.flap([-dx, -L - b], [w + dx, -L - b], Math.min(h * 0.4, 8), a * 0.06);
    }
  } else if (k === "correo") {
    const s = Math.min(d * 0.24, 20, h);
    p.rect(0, -h, w, h);
    p.rect(0, -h - d, w, d);
    p.flap([0, -h - d], [w, -h - d], s, w * 0.12);
    p.rect(0, d, w, h);
    p.rect(0, d + h, w, d * 0.56);
    for (const x of [-h, w]) {
      p.rect(x, 0, h, d);
      const u = x < 0 ? -h : w + h;
      p.flap([u, 0], [u, d], Math.sign(u) * Math.min(w * 0.2, 15), d * 0.06);
    }
  } else {
    p.rect(0, -h, w, h);
    p.rect(0, -h - d, w, d);
    p.flap([0, -h - d], [w, -h - d], h * 0.8, Math.min(w, h) * 0.09);
    p.rect(0, d, w, h);
    for (const x of [-h, w]) {
      p.rect(x, 0, h, d);
      p.tab([x, 0], [x + h, 0], w * 0.3);
      p.tab([x + h, d], [x, d], w * 0.3);
      const u = x < 0 ? 0 : w;
      p.flap(
        [u, -h - d],
        [u, -h],
        Math.sign(x) * h * 0.7,
        Math.min(h, d) * 0.09,
      );
    }
  }
  return p.end();
}
export function equipment(k, v, { relief = 0 } = {}) {
  const [w, d, h, a, b, c] = v;
  if (["bolsa", "tarjetas", "curva", "leche", "asa"].includes(k))
    return [carton(k, v, relief)];
  if (k === "almohada") return [pillow(v, relief)];
  if (["expositor", "encajable", "trapecio", "correo", "baja"].includes(k))
    return [tray(k, v, relief)];
  if (k === "paneles") {
    const sides = [w, d, w, d].map((u) => {
      const p = piece(relief);
      p.rect(0, 0, u, h);
      p.tab([u, 0], [u, h], Math.min(w, d) * 0.28);
      return p.end();
    });
    const cap = () => {
      const p = piece(relief);
      p.rect(0, 0, w, d);
      const base = box(0, 0, w, d);
      base.forEach((v, i) => p.tab(v, base[(i + 1) % 4], h * 0.35));
      return p.end();
    };
    return [...sides, cap(), cap()];
  }
  if (k === "separador") {
    requireFit(
      c <= Math.min(w, d) * 0.22 && c <= h * (relief ? 0.3 : 0.2),
      "Reduce el grosor de las ranuras.",
    );
    const make = (count, width, reverse) => {
      const p = piece(relief),
        t = c;
      const path = [
        [0, h],
        [0, 0],
      ];
      for (let i = 1; i < count; i++) {
        const x = i * width;
        path.push(
          [x - t / 2, 0],
          [x - t / 2, h / 2],
          [x + t / 2, h / 2],
          [x + t / 2, 0],
        );
      }
      path.push([count * width, 0], [count * width, h]);
      p.face(path.map(([x, y]) => [x, reverse ? h - y : y]));
      return p.end();
    };
    return [
      ...seq(a - 1, () => make(b, d, false)),
      ...seq(b - 1, () => make(a, w, true)),
    ];
  }
  if (k === "marco" || k === "inserto") {
    const W = k === "marco" ? w - 2 * a : a,
      D = k === "marco" ? d - 2 * a : b;
    requireFit(
      W > 0 && D > 0 && W < w && D < d,
      "El hueco debe quedar dentro de la base.",
    );
    const x = (w - W) / 2,
      y = (d - D) / 2;
    const p = piece(relief);
    p.rect(0, 0, w, d);
    if (k === "marco") {
      p.hole(box(x, y, W, D));
      const base = box(0, 0, w, d);
      base.forEach((v, i) => {
        const [u, z] = p.flap(v, base[(i + 1) % 4], h);
        const lip = Math.min(a * 0.6, 10, w * 0.4, d * 0.4);
        p.flap(u, z, lip, lip);
      });
      return [p.end(), flat(base)];
    }
    const finger = v[6],
      r = finger / 2;
    requireFit(
      c <= h && r < x && finger < D * 0.7,
      "Comprueba la profundidad y deja espacio a ambos lados para las muescas.",
    );
    const arc = (s) =>
      seq(33, (i) => [
        (s > 0 ? x + W : x) + s * r * Math.sin((Math.PI * i) / 32),
        d / 2 - s * r * Math.cos((Math.PI * i) / 32),
      ]);
    p.hole([
      [x, y],
      [x + W, y],
      ...arc(1),
      [x + W, y + D],
      [x, y + D],
      ...arc(-1),
    ]);
    for (const [i, u] of box(0, 0, w, d).entries())
      p.flap(u, box(0, 0, w, d)[(i + 1) % 4], h);
    // A second cross forms a floor with split walls at the thumb cutouts.
    const f = piece(relief),
      y1 = (D - finger) / 2,
      y2 = D - y1;
    f.face([
      [0, 0],
      [W, 0],
      [W, y1],
      [W, y2],
      [W, D],
      [0, D],
      [0, y2],
      [0, y1],
    ]);
    f.rect(0, -c, W, c);
    f.rect(0, D, W, c);
    for (const i of [-c, W]) {
      f.rect(i, 0, c, y1);
      f.rect(i, y2, c, y1);
    }
    return [p.end(), f.end()];
  }
  if (k === "cesta") {
    const handle = piece(relief);
    handle.rect(0, 0, w + 2 * a, Math.min(d / 3, 14));
    return [wall(box(0, 0, w, d), h, true, relief), handle.end()];
  }
  if (k === "etiqueta") {
    const p = piece(relief),
      r = Math.min(w, d) * 0.2;
    requireFit(
      h <= r * 0.8,
      "El orificio es demasiado grande para esta etiqueta.",
    );
    p.face([
      [0, r],
      [r, 0],
      [w - r, 0],
      [w, r],
      [w, d],
      [0, d],
    ]);
    p.hole(
      regular(32, Math.min(r * 0.4, h / 2)).map((v) => add(v, [w / 2, r])),
    );
    return [p.end()];
  }
  if (k === "farol") {
    requireFit(h * 2 < Math.min(w, d), "Reduce el margen de la ventana.");
    const p = strip([w, w, w, w], d, true, relief);
    for (let i = 0; i < 4; i++) p.hole(box(i * w + h, h, w - 2 * h, d - 2 * h));
    return [p.end()];
  }
}
