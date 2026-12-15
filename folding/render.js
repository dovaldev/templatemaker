import earcut from "earcut";
import { V, sub, mul, sum, Z } from "./math.js";

// Orthographic software rasterizer. Depth testing also works on devices
// without WebGL. World coordinates (including the paper skins) are in mm.
const palette = [
  [246, 146, 69],
  [90, 123, 238],
  [61, 183, 158],
  [226, 98, 126],
  [171, 125, 225],
  [242, 189, 67],
  [90, 181, 221],
];
export function paint(canvas, faces, stock, az, el, zoom, texture, uv, mixer) {
  const ctx = canvas.getContext("2d");
  const ratio = Math.min(2, 1350 / canvas.clientWidth);
  const w = Math.round(canvas.clientWidth * ratio),
    h = Math.round(canvas.clientHeight * ratio);
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const image = ctx.createImageData(w, h),
    pixels = new Uint32Array(image.data.buffer);
  const depth = new Float32Array(w * h).fill(-Infinity);
  const right = V(Math.cos(az), Math.sin(az)),
    front = V(
      Math.sin(az) * Math.cos(el),
      -Math.cos(az) * Math.cos(el),
      Math.sin(el),
    );
  const down = right.clone().cross(front);
  // Match SVG's downward Y axis when the decorated sheet is fully open.
  if (texture) {
    right.y *= -1;
    down.y *= -1;
    front.y *= -1;
  }
  const view = (p) => V(right.dot(p), down.dot(p), front.dot(p));
  let l = Infinity,
    r = -Infinity,
    b = -Infinity,
    u = Infinity;
  for (const f of faces)
    for (const p of f.points) {
      const { x, y } = view(p);
      l = Math.min(l, x);
      r = Math.max(r, x);
      u = Math.min(u, y);
      b = Math.max(b, y);
    }
  const scale =
    0.86 * zoom * Math.min(w / (r - l + stock), h / (b - u + stock));
  const center = V(
    w / 2 - ((l + r) * scale) / 2,
    h / 2 - ((u + b) * scale) / 2,
  );
  const screen = (p) => view(p).multiplyScalar(scale).add(center);
  let material = texture,
    hit = 0;
  if (mixer) {
    if (mixer.hits?.length !== w * h) mixer.hits = new Int16Array(w * h);
    else mixer.hits.fill(0);
  }
  function sample(u, v, shade) {
    const { pixels, width, height, repeat } = material;
    let x = Math.floor(u),
      y = Math.floor(v);
    if (repeat) {
      x = ((x % width) + width) % width;
      y = ((y % height) + height) % height;
    }
    const i =
      x < 0 || x >= width || y < 0 || y >= height ? -1 : 4 * (y * width + x);
    const r = i < 0 ? 255 : pixels[i],
      g = i < 0 ? 255 : pixels[i + 1],
      b = i < 0 ? 255 : pixels[i + 2];
    return 0xff000000 | (r * shade) | ((g * shade) << 8) | ((b * shade) << 16);
  }
  function triangle(a, b, c, color, A, B, C, shade) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      ex = c.x - a.x,
      ey = c.y - a.y;
    const det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-8) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x))),
      x1 = Math.min(w - 1, Math.floor(Math.max(a.x, b.x, c.x)));
    const y0 = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y))),
      y1 = Math.min(h - 1, Math.floor(Math.max(a.y, b.y, c.y)));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const s = ((x - a.x) * ey - (y - a.y) * ex) / det,
          t = ((y - a.y) * dx - (x - a.x) * dy) / det;
        if (s < -1e-7 || t < -1e-7 || s + t > 1.0000001) continue;
        const i = y * w + x,
          z = a.z + s * (b.z - a.z) + t * (c.z - a.z);
        if (z >= depth[i] - 1e-4) {
          pixels[i] = A
            ? sample(
                A[0] + s * (B[0] - A[0]) + t * (C[0] - A[0]),
                A[1] + s * (B[1] - A[1]) + t * (C[1] - A[1]),
                shade,
              )
            : color;
          if (mixer) {
            mixer.hits[i] = hit;
          }
          depth[i] = z;
        }
      }
  }
  function line(a, b, color) {
    const n =
      Math.ceil(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))) || 1;
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        x = Math.round(a.x + (b.x - a.x) * t),
        y = Math.round(a.y + (b.y - a.y) * t);
      const i = y * w + x,
        z = a.z + (b.z - a.z) * t;
      if (x >= 0 && y >= 0 && x < w && y < h && z >= depth[i] - 1) {
        pixels[i] = color;
        depth[i] = Math.max(z, depth[i]);
      }
    }
  }
  const light = V(-0.35, -0.52, 0.8).normalize();
  for (const [
    index,
    { points, holes, style, part, outline, gauge, side: wing },
  ] of faces.entries()) {
    let coords = uv?.[index];
    const normal = V();
    for (let j = 1; j < points.length - 1; j++)
      normal.add(
        sub(points[j], points[0]).cross(sub(points[j + 1], points[0])),
      );
    if (normal.lengthSq() < 1e-18) continue;
    normal.normalize();
    material = texture;
    if (mixer) {
      const f = mixer.faces()[index],
        s = normal.dot(front) * f.sign < 0 ? -1 : 1;
      hit = f.group * s;

      const override = mixer.get(f.group, s, index);
      if (override) {
        material = override.texture;
        coords = override.coords;
      }
    }
    if (normal.dot(front) < 0) normal.negate();
    const rings = [points, ...holes],
      all = [],
      starts = [];
    for (const path of rings) {
      starts.push(all.length);
      all.push(...path);
    }
    const axis = normal
        .clone()
        .cross(Math.abs(normal.z) < 0.9 ? Z : right)
        .normalize(),
      other = normal.clone().cross(axis);
    const indices =
      outline || holes.length
        ? earcut(
            all.flatMap((p) => [p.dot(axis), p.dot(other)]),
            starts.slice(1),
          )
        : points.length === 3
          ? [0, 1, 2]
          : [0, 1, 2, 0, 2, 3];
    const base =
      wing !== undefined && !material
        ? [255, 249, 218]
        : material
          ? [227, 220, 210]
          : palette[part % palette.length];
    const color = (f) =>
      base.reduce(
        (c, n, i) => c | (Math.min(255, Math.round(n * f)) << (8 * i)),
        0xff000000,
      );
    const fill = color(
        (0.74 + 0.34 * normal.dot(light) + 0.1 * normal.dot(front)) *
          (1 - style * 0.045),
      ),
      edge = color(0.46);
    const delta = mul(normal, (gauge ?? stock) / 2);
    const top = all.map((p) => screen(sum(p, delta))),
      bottom = all.map((p) => screen(sub(p, delta)));
    for (let j = 0; j < indices.length; j += 3) {
      const a = indices[j],
        b = indices[j + 1],
        c = indices[j + 2];
      const shade = Math.min(
        1,
        0.77 + 0.25 * normal.dot(light) + 0.13 * normal.dot(front),
      );
      for (const side of [top, bottom])
        triangle(
          side[a],
          side[b],
          side[c],
          fill,
          coords?.[a],
          coords?.[b],
          coords?.[c],
          shade,
        );
    }
    for (const [j, path] of rings.entries())
      for (let i = 0; i < path.length; i++) {
        const a = starts[j] + i,
          b = starts[j] + ((i + 1) % path.length);
        const rim = outline ? edge : fill;
        triangle(top[a], bottom[a], bottom[b], rim);
        triangle(top[a], top[b], bottom[b], rim);
        if (outline) line(top[a], top[b], edge);
      }
  }
  if (mixer?.active()) {
    const ids = mixer.hits,
      group = mixer.active(),
      side = mixer.which();
    const d = Math.max(1, Math.round(1.5 * ratio));
    for (let i = 0; i < ids.length; i++) {
      const n = ids[i];
      if (Math.abs(n) !== group || (side && n * side < 0)) continue;
      if (
        ids[i - d] !== n ||
        ids[i + d] !== n ||
        ids[i - w * d] !== n ||
        ids[i + w * d] !== n
      )
        pixels[i] = 0xff24dffa;
    }
  }
  ctx.putImageData(image, 0, 0);
}
