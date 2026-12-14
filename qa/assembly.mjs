import { createInterface } from "node:readline";
import assert from "node:assert/strict";
import { make } from "../geometry.js";
import { model3d } from "../folding/engine.js";
import { closure } from "../folding/fit.js";
let total = 0,
  checked = 0;
const keys = new Set();
for await (const line of createInterface({ input: process.stdin })) {
  const { k, values } = JSON.parse(line);
  const model = model3d(k, values, make(k, values));
  for (const t of [0, 0.5, 1]) {
    const faces = model.draw(t);
    for (const f of faces)
      for (const p of f.points)
        assert.ok(Number.isFinite(p.x + p.y + p.z), k + " " + values);
    if (t === 1) {
      const test = closure(k, values, faces);
      if (test) {
        checked++;
        keys.add(k);
        assert.equal(test.open, test.expected, k + " " + values);
      }
    }
  }
  total++;
}
assert.ok(total > 0);
console.log({ total, checked, models: keys.size });
