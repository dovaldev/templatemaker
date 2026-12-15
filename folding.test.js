import test from "node:test";
import assert from "node:assert/strict";
import { make, models } from "./geometry.js";
import { model3d } from "./folding/engine.js";
import { inspect, clearance, seams, closure } from "./folding/fit.js";
import { V } from "./folding/math.js";
import { covered } from "./folding/surfaces.js";
const model = (k, v = models[k][1]) => model3d(k, v, make(k, v));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + " ≠ " + b);
for (const k of Object.keys(models))
  test("Montaje reversible en mm · " + k, () => {
    const m = model(k);
    const flat = m.draw(0);
    for (const t of [0, 0.3, 0.75, 1, 0.45, 0]) {
      const faces = m.draw(t, 0, 0.3);
      assert.equal(new Set(faces.map((f) => f.part)).size, m.plans.length);
      for (const f of faces)
        for (const p of [...f.points, ...f.holes.flat()]) {
          assert.ok(Number.isFinite(p.x + p.y + p.z));
          if (!t) near(p.z, 0);
        }
      if (!t) assert.deepEqual(faces, flat);
    }
    for (const p of m.plans)
      if (p.joints) {
        assert.equal(p.joints.length, p.list.length - 1);
        const folded = p.draw(0.6);
        for (const [i, f] of p.list.entries())
          f.points.forEach((v, j) =>
            near(
              v.distanceTo(f.points[0]),
              folded[i].points[j].distanceTo(folded[i].points[0]),
            ),
          );
      }
    for (const stock of [0.1, 0.3, 1.2]) {
      const { joint, margin } = inspect(m, stock, 0.1);
      if (k !== "etiqueta") assert.ok(joint);
      if (joint) assert.equal(joint.open, joint.expected);
      if (margin !== null) assert.ok(Number.isFinite(margin));
    }
  });
test("Tapa, costura, tolerancia y ranura", () => {
  for (const k of ["tapa", "explosiva", "cajon", ...covered]) {
    const m = model(k);
    const thin = inspect(m, 0.3, 0.1),
      thick = inspect(m, 1.2, 0.1);
    assert.ok(!thin.warning, k);
    assert.ok(thick.warning, k);
    near(thin.margin - thick.margin, 1.8);
    near(thin.margin - inspect(m, 0.3, 0.2).margin, 0.1);
  }
  near(inspect(model("separador"), 0.3, 0.1).margin, 0.6);
  assert.ok(inspect(model("separador"), 0.9, 0.1).warning);
  assert.ok(
    inspect(model("inserto", [110, 75, 18, 69, 44, 18, 16]), 0.3, 0.1).warning,
  );
});
test("Cruces y contornos cóncavos", () => {
  const shape = (a) => a.map(([x, y]) => V(x, y));
  const lid = shape([
    [0, 0],
    [10, 0],
    [10, 10],
    [6, 10],
    [6, 4],
    [4, 4],
    [4, 10],
    [0, 10],
  ]);
  near(
    clearance(
      shape([
        [1, 1],
        [9, 1],
        [9, 8],
        [1, 8],
      ]),
      lid,
    ),
    0,
  );
  near(
    clearance(
      shape([
        [1, 1],
        [9, 1],
        [9, 3],
        [1, 3],
      ]),
      lid,
    ),
    1,
  );
});
test("El correo no rebasa los cantos", () => {
  for (const h of [10, 14, 24]) {
    const pts = model("correo", [110, 70, h])
      .draw(1)
      .flatMap((f) => f.points.map((p) => p.z));
    near(Math.min(...pts), 0);
    near(Math.max(...pts), h);
  }
});
test("Soma cerrado por pieza y esfera con coordenadas en el límite del redondeo", () => {
  const soma = model("soma").draw(1);
  for (let i = 0; i < 7; i++)
    assert.equal(seams(soma.filter((f) => !f.glue && f.part === i)).open, 0);
  const sphere = model("esfera", [164.577, 25, 20]);
  assert.equal(seams(sphere.draw(1).filter((f) => !f.glue)).open, 0);
  const box = model("cubo").draw(1);
  box[0].points[0].x += 0.001;
  assert.ok(closure("cubo", [], box).open > 0);
});
