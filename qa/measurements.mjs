import { forStock } from "../material.js";
import { models, make, labels } from "../geometry.js";
import { dimension } from "../catalog.js";
import assert from "node:assert/strict";
// Fixed seed, no third-party sample data. Emit one geometry per accepted case.
let state = 912;
const rand = () =>
  (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
let ok = 0,
  rejected = 0;
for (const [k, [, v]] of Object.entries(models)) {
  const dims = labels(k).map(dimension);
  const cases = [v];
  for (const [i, [lo, hi, count, mm]] of dims.entries()) {
    for (let x of count
      ? Array.from({ length: hi - lo + 1 }, (_, i) => i + lo)
      : mm
        ? [lo, hi, lo * 1.5, hi * 0.45]
        : [lo, hi]) {
      const a = v.slice();
      a[i] = x;
      cases.push(a);
    }
    for (const invalid of [
      NaN,
      Infinity,
      lo - 1,
      hi + 1,
      ...(count ? [lo + 0.5] : []),
    ]) {
      const a = v.slice();
      a[i] = invalid;
      assert.throws(() => make(k, a), RangeError);
    }
  }
  for (let j = 0; j < 20; j++)
    cases.push(
      v.map((a, i) => {
        const [lo, hi, count, mm] = dims[i];
        return count
          ? lo + Math.floor(rand() * (hi - lo + 1))
          : mm
            ? Math.min(
                hi,
                Math.max(lo, +(a * Math.exp(5 * rand() - 2.5)).toFixed(3)),
              )
            : +(lo + rand() * (hi - lo)).toFixed(2);
      }),
    );
  for (const values of cases) {
    try {
      const g = process.argv.includes("--auto")
        ? forStock(k, values, { stock: 0.3, tolerance: 0.1 })
        : make(k, values);
      console.log(
        JSON.stringify({ k, values, faces: g.faces, cut: g.cut, fold: g.fold }),
      );
      ok++;
    } catch (e) {
      if (!(e instanceof RangeError) || values === v) throw e;
      rejected++;
    }
  }
}
console.error({ ok, rejected });
