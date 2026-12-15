import test from "node:test";
import assert from "node:assert/strict";
import { models, make } from "./geometry.js";
import { model3d } from "./folding/engine.js";
import { panels } from "./folding/panels.js";
import { paint } from "./folding/render.js";

test("Panel groups remain addressable while folding every template", () => {
  for (const [key, [, v]] of Object.entries(models)) {
    const m = model3d(key, v, make(key, v)),
      flat = m.draw(0),
      table = panels(flat);
    const groups = new Set(table.map((x) => x.group));
    assert.equal(groups.size, Math.max(...groups), key);
    for (const t of [0.4, 1])
      assert.deepEqual(
        m.draw(t).map((f) => f.part),
        table.map((f) => f.part),
        key,
      );
    for (const row of table) assert.equal(Math.abs(row.sign), 1);
  }
});
test("Front and back retain separate paper and hit IDs even with reversed winding", () => {
  let result;
  const canvas = {
    clientWidth: 50,
    clientHeight: 50,
    getContext: () => ({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (im) => (result = im.data),
    }),
  };
  const v = models.etiqueta[1],
    faces = model3d("etiqueta", v, make("etiqueta", v)).draw(0);
  for (const flip of [false, true]) {
    if (flip) faces[0].points.reverse();
    const mixer = {
      active: () => 0,
      faces: () => panels(faces),
      get: (_, s) => ({
        texture: {
          width: 1,
          height: 1,
          pixels: s === 1 ? [255, 0, 0] : [0, 0, 255],
        },
        coords: [...faces[0].points, ...faces[0].holes.flat()].map(() => [
          0, 0,
        ]),
      }),
    };
    for (const sign of [1, -1]) {
      paint(canvas, faces, 0.3, 0, (sign * Math.PI) / 2, 1, null, null, mixer);
      const i = 5050;
      assert.equal(mixer.hits[i], sign);
      assert.ok(result[i * 4 + (sign === 1 ? 0 : 2)] > 100);
    }
  }
});
