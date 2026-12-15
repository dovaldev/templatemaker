import test from "node:test";
import assert from "node:assert/strict";
import { projects } from "./projects.js";
import { make } from "./geometry.js";
import { model3d } from "./folding/engine.js";
import { inspect, closure } from "./folding/fit.js";
import { sheet } from "./files.js";
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-6, `${x} != ${y}`);
function model(k, v = projects[k][1]) {
  return model3d(k, v, make(k, v));
}
function span(fs, i, axis) {
  const points = fs
    .filter((f) => f.part === i)
    .flatMap((f) => f.points.map((p) => p[axis]));
  return [Math.min(...points), Math.max(...points)];
}
const vertices = (f) => [...f.points, ...f.holes.flat()];
for (const [k, [, values]] of Object.entries(projects)) {
  test(
    k + " conserva paneles, perforaciones y uniones al plegar y desplegar",
    () => {
      for (const v of [values, values.map((x) => x * 1.17)]) {
        const m = model(k, v),
          flat = m.draw(0);
        for (const p of m.plans)
          assert.equal(p.joints.length, p.list.length - 1);
        const steps = [0, 0.18, 0.52, 0.71, 0.81, 0.91, 1];
        const frames = steps.map((t) => m.draw(t, 0, 0.3));
        for (let n = steps.length - 1; n >= 0; n--) {
          const frame = m.draw(steps[n], 0, 0.3);
          assert.equal(frame.length, flat.length);
          frame.forEach((face, i) => {
            const a = vertices(face),
              b = vertices(flat[i]),
              c = vertices(frames[n][i]);
            assert.equal(a.length, b.length);
            a.forEach((p, j) => {
              near(p.distanceTo(c[j]), 0);
              for (const h of [0, 1, (j + 1) % a.length])
                near(p.distanceTo(a[h]), b[j].distanceTo(b[h]));
            });
          });
        }
        const check = closure(k, v, m.draw(1));
        for (const part of check.parts) assert.equal(part.open, part.expected);
      }
    },
  );
}
test("Los 24 cajones entran por delante y conservan la holgura", () => {
  const m = model("adviento"),
    start = m.draw(0.72),
    end = m.draw(1);
  for (let i = 0; i < 48; i += 2) {
    assert.ok(span(start, i, "y")[1] < span(start, i + 1, "y")[0]);
    for (const axis of ["x", "z", "y"]) {
      const [a, b] = span(end, i, axis),
        [u, v] = span(end, i + 1, axis);
      near(a - u, axis === "y" ? 0 : 1);
      near(v - b, axis === "y" ? 0 : 1);
    }
  }
});
test("Paginación sin pérdida de cortes, pliegues ni números", () => {
  for (const k of Object.keys(projects))
    for (const size of ["A4", "Carta"]) {
      const { g } = model(k),
        pages = sheet(g, size);
      assert.ok(pages, k);
      if (k === "adviento") {
        assert.equal(pages.length, 8);
        assert.deepEqual(
          pages.drawings.flatMap((p) => p.marks.map((m) => +m.label)),
          Array.from({ length: 24 }, (_, i) => i + 1),
        );
      }
      if (!pages.drawings) continue;
      for (const field of ["cut", "fold", "reverse", "marks"])
        assert.equal(
          pages.drawings.flatMap((p) => p[field]).length,
          g[field].length,
        );
      pages.drawings.forEach((p, i) => {
        assert.ok(
          p.width + 14 <= pages[i][0] + 1e-6 &&
            p.height + 14 <= pages[i][1] + 1e-6,
        );
        for (const {
          at: [x, y],
        } of p.marks)
          assert.ok(x > 0 && x < p.width && y > 0 && y < p.height);
      });
    }
});
test("El grosor cambia el ajuste de las piezas superpuestas", () => {
  for (const k of ["adviento", "maleta", "multicapa", "cuaderno", "carrusel"]) {
    const m = model(k);
    assert.ok(inspect(m, 0.3, 0.1).margin > 0, k);
    assert.ok(inspect(m, 2, 0.1).margin < 0, k);
  }
});
test("El tejado y los postes giran sobre la base fija", () => {
  const m = model("carrusel"),
    start = m.draw(0.8),
    turn = m.draw(0.85);
  assert.deepEqual(start[0], turn[0]);
  assert.ok(start[2].points[0].distanceTo(turn[2].points[0]) > 20);
  for (const fs of [start, turn, m.draw(1)])
    for (let i = 2; i < 6; i++) {
      const [bottom, top] = span(fs, i, "z");
      near(bottom, span(fs, 1, "z")[1]);
      near(top, span(fs, 6, "z")[0]);
    }
});
test("Las dos bisagras de la tarjeta mantienen el escalón unido al cerrar", () => {
  const m = model("popup");
  for (const t of [0.62, 0.71, 0.81, 0.92, 1]) {
    const [top, back, front, foot] = m.draw(t).filter((f) => f.part === 1);
    for (const [a, b] of [
      [top, back],
      [top, front],
      [front, foot],
    ])
      assert.equal(
        a.points.filter((p) => b.points.some((q) => p.distanceTo(q) < 1e-6))
          .length,
        2,
      );
    for (const p of foot.points) near(p.z, 0);
  }
  assert.ok(span(m.draw(0.81), 0, "z")[1] < 3);
});
