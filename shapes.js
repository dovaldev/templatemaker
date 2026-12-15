import {
  piece,
  strip,
  box,
  seq,
  regular,
  add,
  dist,
  tau,
  polar,
  bounds,
} from "./drawing.js";
import { flat, wall, requireFit } from "./packaging.js";
const rad = (a) => (a * tau) / 360;
const star = (n, r, t) =>
  seq(n * 2, (i) => polar(i % 2 ? t : r, Math.PI * (i / n - 0.5)));
function fit(points, w, d) {
  const b = bounds(points);
  return points.map(([x, y]) => [
    ((x - b.x) * w) / b.width,
    ((y - b.y) * d) / b.height,
  ]);
}
// Each wall is measured along the actual sampled contour, including concave edges.
function wrapBand(relief, points, h, smooth = false, breaks = []) {
  const lengths = points.map((a, i) =>
    dist(a, points[(i + 1) % points.length]),
  );
  const length = lengths.reduce((a, b) => a + b, 0);
  const p = piece(relief),
    spacing = smooth ? Math.min(5, length / 16) : 10;
  let x = 0,
    last = 0;
  const cuts = [0],
    scores = [];
  lengths.forEach((v, i) => {
    x += v;
    if (!smooth || breaks.includes(i + 1) || i === lengths.length - 1) {
      const n = Math.ceil((x - last) / spacing);
      for (let j = 1; j <= n; j++) cuts.push(last + ((x - last) * j) / n);
      if (i < lengths.length - 1) scores.push(x);
      last = x;
    }
  });
  p.face([
    [0, 0],
    [length, 0],
    ...cuts
      .slice()
      .reverse()
      .map((t) => [t, h]),
  ]);
  for (const z of scores) p.line([z, 0], [z, h]);
  // A tab may not reach past either bisector of a convex corner.
  // Omit tabs around the heart cusp, where the sides are almost tangent.
  const corners = [];
  let distance = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points.at(i - 1),
      b = points[i],
      c = points[(i + 1) % points.length];
    const ux = a[0] - b[0],
      uy = a[1] - b[1],
      vx = c[0] - b[0],
      vy = c[1] - b[1];
    const cross = uy * vx - ux * vy;
    const slope =
      cross > 0
        ? cross / (lengths.at(i - 1) * lengths[i] + ux * vx + uy * vy)
        : Infinity;
    if (!smooth || breaks.includes(i)) corners.push([distance, slope]);
    distance += lengths[i];
  }
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i],
      w = b - a;
    const inset = w * 0.32;
    let depth = Math.min(h * 0.35, w * 0.75, 5);
    for (const [x, slope] of corners) {
      const run = Math.min(
        Math.abs(a + inset - x),
        Math.abs(b - inset - x),
        Math.abs(b - inset - x - length),
        Math.abs(a + inset - x + length),
      );
      if (smooth && run < w * 1.6) depth = 0;
      else if (!smooth) depth = Math.min(depth, run * slope * 0.94);
    }
    if (depth > 0.5)
      p.flap([b, h], [a, h], depth, Math.min(w * 0.42, inset + relief));
  }
  p.tab(
    [length, 0],
    [length, h],
    Math.min(6, lengths[0] * 0.4 + (smooth ? 3 : 0)),
  );
  return [flat(points), p.end()];
}
function shaped(k, v, relief) {
  const wrap = (...args) => wrapBand(relief, ...args);
  const [w, d, h, l, c, n] = v;
  if (k === "redonda" || k === "poligonalTapa" || k === "estrellaCaja") {
    const [D, H, L, C, N] = v;
    const parts = (r, t) =>
      k === "redonda"
        ? wrap(regular(192, r), t, true)
        : k === "poligonalTapa"
          ? wrap(regular(N, r), t)
          : wrap(star(N, r, 0.57 * r), t);
    return [...parts(D / 2, H), ...parts(D / 2 + C, L)];
  }
  if (k === "rombo") {
    const make = (u, t) =>
      wrap(
        [[0, 0], [u, 0], add([u, 0], polar(u, rad(c))), polar(u, rad(c))],
        t,
      );
    return [...make(w, d), ...make(w + (2 * l) / Math.sin(rad(c)), h)];
  }
  function path(a, b) {
    if (k === "ataud")
      return [
        [a * 0.22, 0],
        [a * 0.78, 0],
        [a, b * 0.27],
        [a * 0.78, b],
        [a * 0.22, b],
        [0, b * 0.27],
      ];
    if (k === "porcion")
      return [
        [a, b],
        [0, b],
        [a / 2, 0],
      ];
    if (k === "corazon")
      return fit(
        seq(192, (i) => {
          const t = (i * tau) / 192;
          return [
            16 * Math.sin(t) ** 3,
            -13 * Math.cos(t) +
              5 * Math.cos(t * 2) +
              2 * Math.cos(t * 3) +
              Math.cos(t * 4),
          ];
        }),
        a,
        b,
      );
    return fit(
      seq(192, (i) => {
        const t = (i * tau) / 192;
        return [
          Math.sin(t) * (k === "huevo" ? 1 - n * 0.01 * Math.cos(t) : 1),
          -Math.cos(t),
        ];
      }),
      a,
      b,
    );
  }
  if (k === "porcion") {
    // Expand each side about the incenter so that every edge moves by c.
    const radius = (w * d) / (w + 2 * Math.hypot(w / 2, d)),
      factor = 1 + c / radius;
    return [...wrap(path(w, d), h), ...wrap(path(w * factor, d * factor), l)];
  }
  if (k === "corazon") {
    // Square dilation of the four monotone arcs around the notch and tip.
    const body = path(w, d),
      right = body.slice(0, 97);
    const peak = right.findIndex(([, y]) => y === 0);
    const mid = w / 2;
    const side = [];
    if (right[peak][0] > mid + c) {
      const j = right.findIndex(([x]) => x >= mid + c);
      const [x, y] = right[j - 1],
        [u, z] = right[j];
      side.push([mid, y + ((z - y) * (mid + c - x)) / (u - x) - c]);
      for (let i = j; i <= peak; i++)
        if (right[i][0] > mid + c + 1e-6) side.push(add(right[i], [-c, -c]));
    } else side.push([mid, -c]);
    for (let i = peak; i <= 48; i++) side.push(add(right[i], [c, -c]));
    for (let i = 48; i <= 96; i++) side.push(add(right[i], [c, c]));
    const lid = [
      ...side,
      ...side
        .slice(1)
        .reverse()
        .map(([x, y]) => [w - x, y]),
    ];
    return [
      ...wrap([...body.slice(48), ...body.slice(0, 48)], h, true, [48, 144]),
      ...wrap(
        [...lid.slice(side.length - 49), ...lid.slice(0, side.length - 49)],
        l,
        true,
        [48, 49, lid.length - side.length + 49],
      ),
    ];
  }
  const parts = (a, b, t) =>
    wrap(
      path(a, b),
      t,
      !["ataud", "porcion"].includes(k),
      k === "corazon" ? [96] : [],
    );
  return [...parts(w, d, h), ...parts(w + 2 * c, d + 2 * c, l)];
}
function fan(n, r, h, base) {
  const p = piece(),
    len = Math.hypot(r, h),
    edge = 2 * r * Math.sin(Math.PI / n);
  const angle = 2 * Math.asin(edge / (2 * len));
  const points = seq(n + 1, (i) => polar(len, (i - n / 2) * angle));
  for (let i = 0; i < n; i++) p.face([[0, 0], points[i], points[i + 1]]);
  if (base) {
    const center = [len * Math.cos(angle / 2), 0];
    // Attach the footprint to the first edge, opposite the apex.
    const direction = (0.5 - n / 2) * angle;
    const o = polar(center[0] + r * Math.cos(Math.PI / n), direction);
    const poly = regular(n, r, direction + Math.PI - Math.PI / n).map((v) =>
      add(o, v),
    );
    p.face(poly);
  }
  return p.end();
}
function sloped(k, [w, d, h, a, b, c]) {
  if (k === "inglete") {
    const r = w / 2;
    const ends = (z, s, phase) =>
      seq(241, (i) => [
        (r * tau * i) / 240,
        z + r * Math.tan(rad(s)) * Math.cos((tau * i) / 240 + rad(phase)),
      ]);
    const u = ends(0, h, 0),
      v = ends(d, a, b);
    requireFit(
      u.every((p, i) => v[i][1] - p[1] > 1),
      "Los planos se cruzan. Aumenta la longitud o reduce la inclinación.",
    );
    return [flat([...u, ...v.reverse()])];
  }
  // r(z)=r0+s*z. Intersect each generator with the two cutting planes before unrolling.
  const r0 = w / 2,
    s = (d - w) / (2 * h),
    f = Math.hypot(1, s);
  function rim(z0, t, phase) {
    return seq(361, (i) => {
      const t0 = (tau * i) / 360,
        tilt = Math.tan(rad(t)) * Math.cos(t0 + rad(phase));
      requireFit(
        1 - s * tilt > 0.001,
        "El corte queda abierto. Reduce los ángulos.",
      );
      const z = (z0 + r0 * tilt) / (1 - s * tilt);
      if (!s) return [r0 * t0, z];
      const theta = ((t0 - Math.PI) * s) / f;
      const radius = ((r0 + s * z) * f) / s;
      return [
        radius * Math.sin(theta),
        radius * Math.cos(theta) - (r0 * f) / s,
      ];
    });
  }
  const u = rim(0, a || 0, 0),
    v = rim(h, b || 0, c || 0);
  if (s)
    requireFit(
      u.every(
        (p, i) =>
          Math.hypot(p[0], p[1] + (r0 * f) / s) * Math.sign(s) <
          Math.hypot(v[i][0], v[i][1] + (r0 * f) / s) * Math.sign(s),
      ),
      "Los planos se cruzan. Aumenta el alto.",
    );
  else
    requireFit(
      u.every((p, i) => p[1] < v[i][1]),
      "Aumenta el alto para separar los planos.",
    );
  return [flat([...u, ...v.reverse()])];
}
export function shapes(k, v, { relief = 0 } = {}) {
  const [w, d, h, a, b, c] = v;
  if (
    [
      "ataud",
      "porcion",
      "huevo",
      "corazon",
      "elipse",
      "redonda",
      "rombo",
      "estrellaCaja",
      "poligonalTapa",
    ].includes(k)
  )
    return shaped(k, v, relief);
  if (["tronco", "inglete", "conoSesgado"].includes(k)) return sloped(k, v);
  if (k === "explosiva")
    return [
      wall(regular(b, w / 2), d, false),
      wall(regular(b, w / 2 + a), h, true, relief),
    ];
  if (k === "gema")
    return [fan(h, w / 2, d / 2, false), fan(h, w / 2, d / 2, false)];
  if (k === "piramideRect") {
    // Four triangular faces around a common apex. Opposite panels have equal base edges.
    const l = Math.hypot(w / 2, d / 2, h);
    const alpha = 2 * Math.asin(w / (2 * l)),
      beta = 2 * Math.asin(d / (2 * l));
    const p = piece();
    let a = -alpha / 2;
    for (let i = 0; i < 4; i++) {
      const b = a + (i % 2 ? beta : alpha);
      p.face([[0, 0], polar(l, a), polar(l, b)]);
      a = b;
    }
    const x = Math.hypot(d / 2, h);
    p.rect(x, -w / 2, d, w);
    p.flap(
      [x + d, -w / 2],
      [x + d, w / 2],
      Math.min(h * 0.25, d * 0.3, 12),
      w * 0.08,
    );
    return [p.end()];
  }
  if (k === "piramideN") return [fan(h, w / 2, d, true)];
  if (k === "poligonal") {
    const n = h,
      r = w / 2,
      e = w * Math.sin(Math.PI / n);
    const p = strip(Array(n).fill(e), d, true, relief);
    for (const s of [-1, 1]) {
      const y = s === -1 ? 0 : d;
      const mid = Math.floor(n / 2);
      const poly = regular(n, r, -Math.PI / 2 - Math.PI / n).map(([x, z]) => [
        (mid + 0.5) * e + x,
        y + s * (z + r * Math.cos(Math.PI / n)),
      ]);
      p.face(poly);
      for (let i = 0; i < n; i++)
        if (i !== mid)
          p.flap(
            [i * e, y],
            [(i + 1) * e, y],
            -s *
              Math.min(
                e * 0.3,
                r * 0.28,
                e * 0.17 * Math.tan(tau / Math.max(5, n)),
              ),
            e * 0.18,
          );
    }
    return [p.end()];
  }
  if (k === "esfera") {
    // Sinusoidal gores preserve distance along meridians and total width at each latitude.
    const len = (Math.PI * w) / 2;
    const point = (i, s) => [
      ((s * len) / d) * Math.sin((Math.PI * i) / h),
      (len * i) / h,
    ];
    return seq(d, () => {
      const p = piece();
      p.face([
        ...seq(h + 1, (i) => point(i, 1)),
        ...seq(h - 1, (i) => point(h - 1 - i, -1)),
      ]);
      for (let i = 1; i < h; i++) p.line(point(i, -1), point(i, 1));
      return p.end();
    });
  }
  if (k === "estrella3d") {
    requireFit(
      d < w * Math.cos(Math.PI / a),
      "Reduce el diámetro interior para formar las puntas.",
    );
    const R = Math.hypot(w / 2, h / 2),
      r = Math.hypot(d / 2, h / 2);
    const x = (h * h + w * d * Math.cos(Math.PI / a)) / (4 * R),
      y = Math.sqrt(r * r - x * x);
    return seq(a * 2, () => {
      const p = piece();
      p.face([
        [0, 0],
        [x, -y],
        [R, 0],
      ]);
      p.face([
        [0, 0],
        [R, 0],
        [x, y],
      ]);
      return p.end();
    });
  }
  if (k === "oblicuo") {
    // Three pairs of parallelograms. Check the Gram determinant for real 3D vectors.
    const [A, B, C] = [a, b, c].map((t) => Math.cos(rad(t)));
    requireFit(
      1 + 2 * A * B * C - A * A - B * B - C * C > 1e-5,
      "Estos tres ángulos no definen un sólido. Acércalos a 90°.",
    );
    const pair = (u, l, t) =>
      seq(2, () =>
        flat([[0, 0], [u, 0], add([u, 0], polar(l, rad(t))), polar(l, rad(t))]),
      );
    return [...pair(w, d, a), ...pair(w, h, b), ...pair(d, h, c)];
  }
}
