// CC0 designs. Coordinates in millimetres, y increases downwards.
export const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
export const tau = Math.PI * 2;
export const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
export const regular = (n, r, start = -Math.PI / 2) =>
  seq(n, (i) => polar(r, start + (tau * i) / n));
export const add = ([x, y], [a, b]) => [x + a, y + b];
export const dist = ([x, y], [a, b]) => Math.hypot(x - a, y - b);
export const box = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
export function bounds(points) {
  const [x, y] = [0, 1].map((i) => Math.min(...points.map((p) => p[i])));
  return {
    x,
    y,
    width: Math.max(...points.map((p) => p[0])) - x,
    height: Math.max(...points.map((p) => p[1])) - y,
  };
}
export function move(g, x, y, rotate = false) {
  const fn = ([a, b]) =>
    rotate ? [x + g.height - b + g.y, y + a - g.x] : [x + a - g.x, y + b - g.y];
  return {
    x,
    y,
    marks: (g.marks || []).map((m) => ({ ...m, at: fn(m.at) })),
    reverse: (g.reverse || []).map((e) => e.map(fn)),
    width: rotate ? g.height : g.width,
    height: rotate ? g.width : g.height,
    ...Object.fromEntries(
      ["cut", "fold", "faces"].map((k) => [k, g[k].map((p) => p.map(fn))]),
    ),
  };
}
export function join(parts) {
  return {
    marks: parts.flatMap((p) => p.marks || []),
    reverse: parts.flatMap((p) => p.reverse || []),
    ...bounds(
      parts.flatMap((p) => [
        [p.x, p.y],
        [p.x + p.width, p.y + p.height],
      ]),
    ),
    ...Object.fromEntries(
      ["cut", "fold", "faces"].map((k) => [k, parts.flatMap((p) => p[k])]),
    ),
  };
}
export function layout(parts) {
  // Pack rows while keeping model order. Each part can also be printed independently.
  const options = [
    120,
    175,
    195,
    245,
    282,
    360,
    450,
    600,
    900,
    1200,
    Infinity,
  ].map((max) => {
    let x = 0,
      y = 0,
      row = 0;
    const pieces = parts.map((p) => {
      if (x && x + p.width > max) {
        y += row + 6;
        x = 0;
        row = 0;
      }
      const m = move(p, x, y);
      x += p.width + 6;
      row = Math.max(row, p.height);
      return m;
    });
    const g = join(pieces);
    const score = Math.max(
      Math.max(g.width, g.height) / 283,
      Math.min(g.width, g.height) / 196,
    );
    return { g, score };
  });
  const result = options.sort(
    (a, b) => Math.round(a.score * 1e9) - Math.round(b.score * 1e9),
  )[0].g;
  return { ...result, parts };
}
export function piece(relief = 0) {
  const edges = new Map(),
    fold = [],
    faces = [],
    holes = [],
    windows = [];
  function outline(points, hole = false) {
    if (!hole) faces.push(points);
    else windows.push(points);
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      if (dist(a, b) < 1e-7) return;
      if (hole) {
        holes.push([a, b]);
        return;
      }
      const id = [a, b]
        .map((p) => p.map((t) => Math.round(t * 1e6)).join(","))
        .sort()
        .join(":");
      if (edges.delete(id)) fold.push([a, b]);
      else edges.set(id, [a, b]);
    });
  }
  function flap(a, b, h, inset = 0) {
    const l = dist(a, b),
      u = (b[0] - a[0]) / l,
      v = (b[1] - a[1]) / l;
    const c = add(a, [h * v + inset * u, -h * u + inset * v]),
      d = add(b, [h * v - inset * u, -h * u - inset * v]);
    outline([a, c, d, b]);
    return [c, d];
  }
  const tab = (a, b, t = 6) => {
    const h = Math.min(t, dist(a, b) * 0.24);
    return flap(a, b, h, Math.min(dist(a, b) * 0.4, h + relief));
  };
  function end() {
    const cut = [...edges.values(), ...holes];
    return { ...bounds(cut.flat()), cut, faces, fold, windows };
  }
  return {
    face: (p) => outline(p),
    hole: (p) => outline(p, true),
    rect: (...v) => outline(box(...v)),
    line: (a, b) => fold.push([a, b]),
    slit: (a, b) => holes.push([a, b]),
    flap,
    tab,
    end,
  };
}
export function strip(widths, h, glue = true, relief = 0) {
  const p = piece(relief);
  let x = 0;
  for (const w of widths) {
    p.rect(x, 0, w, h);
    x += w;
  }
  if (glue) p.tab([x, 0], [x, h], Math.min(8, widths[0] * 0.4));
  return p;
}
