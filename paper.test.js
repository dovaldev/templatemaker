import { placement } from "./paper.js";
import test from "node:test";
import assert from "node:assert/strict";
import { make, models } from "./geometry.js";
import { model3d } from "./folding/engine.js";
test("El giro y la escala se invierten en las coordenadas del papel", () => {
  const g = { x: -123, y: 30, width: 280, height: 115 };
  for (const angle of [-180, -53, 0, 90, 160]) {
    const p = placement(g, { width: 480, height: 240 }, 67, angle, 12, -5);
    const [cx, cy] = p.uv({ x: 29, y: 82.5 });
    assert.ok(Math.hypot(cx - 240, cy - 120) < 1e-8);
    for (const [u, v] of [
      [0, 0],
      [480, 0],
      [0, 240],
      [73, 22],
    ]) {
      const [x, y] = p.uv({
        x: p.x + p.a * u - p.b * v,
        y: p.y + p.b * u + p.a * v,
      });
      assert.ok(Math.hypot(x - u, y - v) < 1e-8);
    }
  }
});
test("Cada vértice conserva su referencia plana durante el montaje", () => {
  for (const [k, [, v]] of Object.entries(models)) {
    const g = make(k, v),
      obj = model3d(k, v, g);
    const shape = (faces) =>
      faces.map((f) => [
        f.part,
        f.points.length,
        ...f.holes.map((h) => h.length),
      ]);
    const flat = obj.draw(0);
    for (const t of [0.5, 1])
      assert.deepEqual(shape(flat), shape(obj.draw(t, 0.85, 0.3)), k);
    if (g.parts) {
      const grouped = flat.map((f) => f.points);
      for (let i = 0; i < g.parts.length; i++) {
        const one = model3d(k, v, g, i).draw(0);
        assert.deepEqual(
          one.map((f) => f.points),
          grouped.filter((_, j) => flat[j].part === i),
          k,
        );
      }
    }
  }
});
