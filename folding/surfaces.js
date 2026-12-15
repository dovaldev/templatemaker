import {
  V,
  X,
  Y,
  Z,
  v,
  sub,
  sum,
  mul,
  pi,
  half,
  turn,
  polar,
  pose,
  faces,
  mapFace,
  panel,
  steps,
} from "./math.js";
import { prepare } from "./rigid.js";
import { seq } from "../drawing.js";
export const covered = [
  "ataud",
  "porcion",
  "huevo",
  "corazon",
  "elipse",
  "redonda",
  "rombo",
  "estrellaCaja",
  "poligonalTapa",
];
const down = mul(Z, -1);
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const quad = (a, b, c, d, style = 0, outline = false) =>
  panel([a, b, c, d], [], style, outline);
function wrapped(k, parts, index, values) {
  const lid = index >= 2;
  const base = parts[lid ? 2 : 0],
    band = parts[lid ? 3 : 1],
    points = base.faces[0].map(v);

  const height = parts[1].faces[0][2][1],
    h = band.faces[0][2][1];
  const center = ["poligonalTapa", "estrellaCaja", "redonda"].includes(k)
    ? V()
    : V(base.x + base.width / 2, base.y + base.height / 2);

  if (k === "porcion")
    center.y =
      base.height -
      (values[0] * values[1]) /
        (values[0] + 2 * Math.hypot(values[0] / 2, values[1])) -
      (lid ? values[4] : 0);
  if (index % 2 === 0)
    return {
      target: pose(sub(V(0, 0, lid ? height : 0), center)),
      draw: () => faces(base),
    };
  const target = pose(
    V(-center.x, -center.y, lid ? height - h : h),
    X,
    lid ? Z : down,
  );
  const dirs = points.map((a, i) => sub(points[(i + 1) % points.length], a));
  let angle = 0,
    length = 0;
  const segments = dirs.map((d, i) => {
    const start = length;
    length += d.length();
    angle += wrapAngle(Math.atan2(d.y, d.x) - angle);
    return { start, length, angle };
  });
  const tabs = faces(band).slice(1);
  return {
    target,
    draw(progress) {
      const t = Math.min(1, progress / 0.6);
      let pos = mul(points[0], t);
      const strokes = segments.map(({ start, length, angle }) => {
        const u = polar(1, angle * t),
          normal = V(-u.y, u.x);
        const origin = pos;
        pos = sum(origin, mul(u, length - start));
        return { origin, u, normal, start, length };
      });
      function at(x, y, order = 0) {
        let lo = 0,
          hi = strokes.length - 1;
        while (lo < hi) {
          const m = (lo + hi) >> 1;
          if (strokes[m].length < x - 1e-6) lo = m + 1;
          else hi = m;
        }
        const { origin, u, normal, start } = strokes[lo];
        const tip = Math.max(0, y - h),
          a = half * Math.max(0, Math.min(1, (progress - 0.6) * 7.5 - order));
        const path = sum(
          sum(origin, mul(u, x - start)),
          mul(normal, tip * Math.sin(a)),
        );
        if (x > length + 1e-6) {
          const end = strokes.at(-1),
            delta = wrapAngle(segments[0].angle - segments.at(-1).angle);
          path
            .copy(pos)
            .addScaledVector(
              end.u
                .clone()
                .applyAxisAngle(
                  Z,
                  t * delta -
                    Math.min(1, t * 3, Math.max(0, (0.72 - progress) / 0.12)),
                ),
              x - length,
            );
        }
        return V(path.x, y - tip * (1 - Math.cos(a)), path.y * (lid ? -1 : 1));
      }
      const sides = strokes.map(({ start, length }, i) =>
        quad(
          at(start, 0),
          at(length, 0),
          at(length, h),
          at(start, h),
          points.length > 40 ? 0 : i % 3,
          points.length < 40,
        ),
      );
      return [
        ...sides,
        ...tabs.map((f, i) => mapFace(f, (p) => at(p.x, p.y, i % 3))),
      ];
    },
  };
}
function roundTube(k, [w, h], p) {
  const len = Math.PI * w;
  return {
    target: pose(V(0, -w / 2, h), X, down),
    draw(t, stock = 0, tabs = false) {
      const at = (x, y) => {
        const a = (x * t * turn) / len;
        return t
          ? V((Math.sin(a) * w) / (2 * t), y, ((1 - Math.cos(a)) * w) / (2 * t))
          : V(x, y);
      };
      if (k === "inglete") {
        const f = p.faces[0];
        const body = seq(240, (i) =>
          quad(...[i, i + 1, 480 - i, 481 - i].map((j) => at(...f[j]))),
        );
        return tabs
          ? body.concat(rollTab(p, ([x, y]) => at(x, y), stock * t))
          : body;
      }
      return [
        ...steps(128, (a, b) =>
          quad(at(len * a, 0), at(len * b, 0), at(len * b, h), at(len * a, h)),
        ),
        ...steps(16, (a, b) => {
          const [o, l, r, end] = p.faces[1];
          function seam(f, from, to) {
            const x = from[0] + f * (to[0] - from[0]),
              y = from[1] + f * (to[1] - from[1]);
            const angle = (turn * x * t) / len;
            return at(x, y).addScaledVector(
              V(Math.sin(angle), 0, -Math.cos(angle)),
              stock * t,
            );
          }
          return quad(
            seam(a, o, l),
            seam(b, o, l),
            seam(b, end, r),
            seam(a, end, r),
            1,
          );
        }),
      ];
    },
  };
}
// Develop the extension on the same curved surface as the sheet. Two
// opposite points must move with the slant radius, even near a cone tip.
function rollTab(p, at, gauge) {
  if (!p.extension) return [];
  const tab = p.glue[0],
    [a, b, c, d] = p.extension.map(v);
  function point(side, f) {
    const root = a.clone().lerp(d, side),
      tip = b.clone().lerp(c, side);
    const pos = (u, w) =>
      at(a.clone().lerp(d, u).lerp(b.clone().lerp(c, u), w).toArray());
    const q = at(root.lerp(tip, f).toArray());
    const n = sub(pos(side + 0.0001, f), q)
      .cross(sub(pos(side, f + 0.0001), q))
      .normalize();
    return q.addScaledVector(n, tab.sign * gauge);
  }
  return steps(10, (l, r) =>
    steps(12, (u, w) => ({
      ...panel(
        [point(l, u), point(l, w), point(r, w), point(r, u)],
        [],
        2,
        false,
      ),
      tab,
      glue: true,
    })),
  ).flat();
}
// Roll a sector by reducing the opening of its supporting cone. Slant
// distances and arc lengths are preserved throughout the motion.
function cone(k, [w, d, h], p) {
  const pointed = k === "cono";
  const slope = pointed ? w / (2 * d) : (d - w) / (2 * h);
  const f = Math.hypot(slope, 1),
    ratio = Math.abs(slope) / f;
  const shift = pointed ? 0 : (w * f) / (2 * slope);
  const points = p.faces[0];
  const target = pose();
  return {
    target,
    draw(t, stock = 0, tabs = false) {
      const opening = Math.cos(t * Math.acos(ratio));
      const at = ([x, y]) => {
        if (!t) return V(x, y);
        if (!slope) {
          const angle = (x * t * 2) / w;
          return V(
            (w * Math.sin(angle)) / (2 * t),
            y,
            (w * (1 - Math.cos(angle))) / (2 * t),
          );
        }
        const r = pointed
          ? Math.hypot(x, y)
          : Math.sign(slope) * Math.hypot(x, y + shift);
        const theta =
          (pointed ? Math.atan2(y, x) : Math.atan2(x / r, (y + shift) / r)) /
          opening;
        const z = (r - shift) * Math.sin(t * Math.acos(ratio));
        return pointed
          ? V(r * opening * Math.cos(theta), r * opening * Math.sin(theta), -z)
          : V(
              r * opening * Math.sin(theta),
              opening * (r - shift - 2 * r * Math.sin(theta / 2) ** 2),
              z,
            );
      };
      const pts = points.map(at);
      const body = seq(360, (i) =>
        pointed
          ? panel([pts[0], pts[i + 1], pts[i + 2]], [], 0, false)
          : quad(pts[i], pts[i + 1], pts[720 - i], pts[721 - i]),
      );
      return tabs ? body.concat(rollTab(p, at, stock * t)) : body;
    },
  };
}
function globe([w, n, h], i) {
  const r = w / 2,
    a = (turn * i) / n;
  const target = pose(
    V(r * Math.sin(a), -r * Math.cos(a), r * half),
    polar(1, a),
    down,
  );
  return {
    target,
    draw(t) {
      function at(j, u) {
        const b = (pi * j) / h,
          theta = (u * pi) / n,
          rad = r * Math.sin(b);
        if (!t) return V(rad * theta, r * b);
        return V(
          (rad * Math.sin(t * theta)) / t,
          r * (half + Math.sin((b - half) * t) / t),
          (r * (1 - Math.cos(t * (b - half))) +
            rad * (1 - Math.cos(t * theta))) /
            t,
        );
      }
      return seq(h, (j) =>
        steps(8, (a, b) =>
          quad(
            at(j, 2 * a - 1),
            at(j, 2 * b - 1),
            at(j + 1, 2 * b - 1),
            at(j + 1, 2 * a - 1),
          ),
        ),
      ).flat();
    },
  };
}
function basket([w, d, h, a], p) {
  const L = w + 2 * a,
    depth = p.height;
  // Solve the circular arc from the chord and the available strip length.
  const glue = Math.min(a * 0.4, h * 0.4, 10),
    arc = L - 2 * glue;
  let lo = 0,
    hi = pi;
  for (let j = 0; j < 52; j++) {
    const m = (lo + hi) / 2;
    if ((arc * Math.sin(m)) / m > w) lo = m;
    else hi = m;
  }
  return {
    target: pose(V(-a, (d - depth) / 2, h)),
    draw(t) {
      const initial = arc / 2,
        angle = hi * t;
      function at(x, y) {
        const u = Math.min(arc, Math.max(0, x - glue)) - initial;
        const extra = x - glue - initial - u;
        const r = angle ? initial / angle : 0;
        return V(
          L / 2 +
            (angle ? r * Math.sin(u / r) : u) +
            extra * Math.cos(t * half),
          y,
          (angle
            ? 2 * r * (Math.sin(angle / 2) ** 2 - Math.sin(u / (2 * r)) ** 2)
            : 0) -
            Math.abs(extra) * Math.sin(t * half),
        );
      }
      const xs = [0, ...seq(65, (i) => glue + (arc * i) / 64), L];
      return xs
        .slice(1)
        .map((b, i) =>
          quad(at(xs[i], 0), at(b, 0), at(b, depth), at(xs[i], depth)),
        );
    },
  };
}
function pillow([w, h, t, notch], p) {
  // Two bowed panels turn about their common longitudinal seam.
  return {
    target: pose(V(), X, down),
    draw(progress, stock = 0) {
      const s = Math.min(1, progress / 0.55);
      // Shorten the chord so the sampled cross-section still measures w.
      let lo = 0,
        hi = w;
      const amplitude = Math.min(t, w * 0.49) * s;
      const heights = seq(97, (i) => amplitude * Math.sin((pi * i) / 96));
      for (let i = 0; i < 32; i++) {
        const chord = (lo + hi) / 2;
        let length = 0;
        for (let j = 1; j <= 96; j++)
          length += Math.hypot(chord / 96, heights[j] - heights[j - 1]);
        if (length > w) hi = chord;
        else lo = chord;
      }
      const width = hi;
      const out = [];
      for (const side of [0, 1]) {
        const phi = side * pi * s;
        function at(i, level) {
          const u = i / 96,
            arc = t * Math.sin(u * pi);
          const depth = heights[i];
          const inset =
            side === 0 && level === 3
              ? Math.sqrt(Math.max(0, (notch / 2) ** 2 - (w * (u - 0.5)) ** 2))
              : 0;
          const end = level === 0 || level === 3;
          const y = level < 2 ? arc : h - arc;
          const angle =
            half * Math.max(0, Math.min(1, (progress - 0.55) / 0.225 - side));
          const z = depth - (end ? (2 * arc - inset) * Math.sin(angle) : 0);
          const q = V(
            (side + u - 1) * width,
            y +
              (level === 0 ? -1 : 1) *
                (end ? (2 * arc - inset) * Math.cos(angle) : 0),
            z,
          );
          return q.applyAxisAngle(Y, phi).add(mul(X, w));
        }
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 96; i++)
            out.push(
              quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), j),
            );
      }
      const tab = faces(p).at(-1);
      out.push(
        mapFace(tab, (q) =>
          V(q.x - 2 * w, q.y, 0)
            .applyAxisAngle(Y, turn * s)
            .add(V(width, 0, 0).applyAxisAngle(Y, pi * s))
            .add(mul(X, w)),
        ),
      );
      return out;
    },
  };
}
function star(p, [w, n]) {
  const pts = p.faces[0].map(v);
  return {
    draw(t) {
      // Corrugated paper rosette with alternating radial ridges.
      const center = V(0, 0, w * 0.14 * t);
      const tips = pts.map((q, i) => V(q.x, q.y, i % 2 ? 0 : w * 0.08 * t));
      return tips.map((q, i) =>
        panel([center, q, tips[(i + 1) % tips.length]], [], i % 2),
      );
    },
  };
}
export function special(k, values, i, p, parts) {
  if (["asa", "leche", "curva", "bolsa"].includes(k))
    return carton(k, values, p);
  if (covered.includes(k)) return wrapped(k, parts, i, values);
  if (["cilindro", "faja", "inglete"].includes(k))
    return roundTube(k, values, p);
  if (["cono", "tronco", "conoSesgado"].includes(k)) return cone(k, values, p);
  if (k === "esfera") return globe(values, i);
  if (k === "cesta" && i === 1) return basket(values, p);
  if (k === "almohada") return pillow(values, p);
  if (k === "estrella") return star(p, values);
}

// A carton closes around its four vertical scores before the top is pinched.
function carton(k, values, p) {
  const [w, d, h, r] = values,
    bag = k === "bolsa",
    curved = k === "curva";
  const top = curved ? 0 : bag ? r : Math.hypot(d / 2, r);
  const rim = curved || bag ? 0 : -p.faces[0][0][1] - top;
  const starts = [0, w, w + d, 2 * w + d, 2 * (w + d)];
  const original = faces(p);
  const base = prepare("tarjetas", values, 0, p);
  if (curved)
    for (const j of base.joints)
      if (j.j % 3 === 0) {
        j.a = V(starts[j.j / 3], 0);
        j.axis = Y;
        j.angle = -half;
      }
  return {
    target: pose(V(0, 0, h), X, down),
    draw(t) {
      const s = bag
          ? Math.max(0, Math.min(1, (t - 0.25) * 3))
          : Math.min(1, t * 2),
        f = bag ? Math.min(1, t * 4) : Math.max(0, (t - 0.625) / 0.375);
      const dir = (i) => V(Math.cos(i * s * half), 0, Math.sin(i * s * half));
      const inward = (i) =>
        V(-Math.sin(i * s * half), 0, Math.cos(i * s * half));
      function at(i, x, y) {
        const bend = curved ? r * Math.sin((pi * y) / h) : 0;
        let q = V(-bend, y, bend * s);
        for (let j = 0; j < i; j++)
          q.addScaledVector(
            dir(j),
            starts[j + 1] - starts[j] + (j % 2 ? -2 : 2) * bend,
          );
        return q.addScaledVector(
          dir(i),
          x - starts[i] + (i % 2 ? -1 : 1) * bend,
        );
      }
      const out = [];
      if (curved) {
        const folded = base.draw(s / 3 + (Math.max(0, t - 0.5) * 4) / 3);
        for (const i of [1, 2, 4, 5, 7, 8, 10, 11]) out.push(folded[i]);
        for (let i = 0; i < 4; i++) {
          const rail = p.faces[3 * i];
          for (let j = 0; j < 48; j++) {
            const u = rail[j],
              z = rail[j + 1],
              a = rail[97 - j],
              b = rail[96 - j];
            out.push(
              quad(at(i, ...u), at(i, ...a), at(i, ...b), at(i, ...z), i % 3),
            );
            if (i === 3) {
              const width = p.faces[12].at(-1)[0] - p.faces[12][0][0];
              const ext = mul(dir(4), width);
              out.push(
                quad(
                  at(i, ...a),
                  sum(at(i, ...a), ext),
                  sum(at(i, ...b), ext),
                  at(i, ...b),
                  1,
                ),
              );
            }
          }
        }
        return out;
      }
      for (let i = 0; i < 4; i++) {
        const x = starts[i],
          z = starts[i + 1],
          m = (x + z) / 2;
        const body = (u, y) => at(i, u, y);
        out.push(
          quad(body(x, 0), body(z, 0), body(z, h), body(x, h), i % 3, true),
        );
        const bottom = original[2 * i + 1];
        const bottomTime = Math.max(
          0,
          Math.min(1, (t - 0.6) * 7.5 - [1, 0, 2, 0][i]),
        );
        out.push(
          mapFace(bottom, (q) =>
            body(
              q.x,
              h + (q.y - h) * Math.cos(half * bottomTime),
            ).addScaledVector(
              inward(i),
              (q.y - h) * Math.sin(half * bottomTime),
            ),
          ),
        );
        if (bag) {
          const point = (u, y) =>
            body(u, y * Math.cos(pi * f)).addScaledVector(
              inward(i),
              -y * Math.sin(pi * f),
            );
          out.push(
            quad(point(x, 0), point(x, -r), point(z, -r), point(z, 0), 1, true),
          );
          continue;
        }
        const alpha = f * Math.atan2(d / 2, r);
        const roof = (u, y) =>
          body(u, -y * Math.cos(alpha)).addScaledVector(
            inward(i),
            y * Math.sin(alpha),
          );
        if (i % 2 === 0) {
          const lip = (u, y) => roof(u, top).addScaledVector(Y, -y);
          out.push(
            quad(
              body(x, 0),
              body(z, 0),
              roof(z, top),
              roof(x, top),
              i % 3,
              true,
            ),
          );
          out.push(
            panel(
              [lip(x, 0), lip(z, 0), lip(z, rim), lip(x, rim)],
              original[2 * i].holes.map((path) =>
                path.map((q) => lip(q.x, -q.y - top)),
              ),
              1,
            ),
          );
        } else {
          const pinch = (u, y) => {
            const ratio = (u - x) / d;
            const end = body(m, -r - y).addScaledVector(
              inward(i),
              Math.min(w * 0.49, d / 2) * 2 * Math.min(ratio, 1 - ratio),
            );
            const moving = body(u, -top - y).lerp(end, f);
            // Keep the outside corners attached to the rotating roof.
            const weight = Math.abs(2 * ratio - 1);
            moving.y +=
              weight *
              top *
              (1 - f + f * Math.cos(Math.atan2(d / 2, r)) - Math.cos(alpha));
            return moving.addScaledVector(
              dir(i),
              Math.sign(0.5 - ratio) *
                weight *
                (top * Math.sin(alpha) - (f * d) / 2),
            );
          };
          const tip = body(m, -d / 2).lerp(
            body(m, -Math.min(d / 2, r * 0.65)).addScaledVector(
              inward(i),
              Math.min(w * 0.45, d * 0.4),
            ),
            f,
          );
          for (const u of [x, z]) {
            out.push(panel([body(u, 0), tip, pinch(u, 0)], [], 2));
            out.push(panel([pinch(u, 0), tip, pinch(m, 0)], [], 1));
            const holes = original[2 * i].holes
              .filter((path) => path[0].x < m === (u === x))
              .map((path) => path.map((q) => pinch(q.x, -q.y - top)));
            out.push(
              panel(
                [pinch(u, 0), pinch(m, 0), pinch(m, rim), pinch(u, rim)],
                holes,
                1,
              ),
            );
          }
          out.push(panel([body(x, 0), body(z, 0), tip], [], 0));
        }
      }
      const tab = original.at(-1),
        seam = starts[4];
      // Split the glue seam at the same scores as the adjacent wall.
      const limits = [-top - rim, -top, 0, h];
      const width = tab.points[1].x - seam;
      function seamPoint(y, x, section) {
        const q = at(3, seam, Math.max(0, y)).addScaledVector(dir(4), x);
        if (section === 2) return q;
        const angle = bag ? pi * f : f * Math.atan2(d / 2, r);
        return q
          .addScaledVector(
            Y,
            Math.max(-top, y) * Math.cos(angle) + Math.min(0, y + top),
          )
          .addScaledVector(inward(0), Math.min(top, -y) * Math.sin(angle));
      }
      for (let j = bag ? 1 : 0; j < 3; j++) {
        const low = limits[j],
          high = limits[j + 1];
        const breaks = [low, -top - rim + width, h - width, high]
          .filter((y) => y >= low && y <= high)
          .sort((a, b) => a - b);
        const edge = (y) =>
          seamPoint(y, Math.min(width, y + top + rim, h - y), j);
        for (let n = 1; n < breaks.length; n++) {
          const a = breaks[n - 1],
            b = breaks[n];
          if (b - a < 1e-7) continue;
          out.push(
            quad(seamPoint(a, 0, j), edge(a), edge(b), seamPoint(b, 0, j), 3),
          );
        }
      }
      return out;
    },
  };
}
