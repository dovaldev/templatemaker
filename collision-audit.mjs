import { forStock } from "./material.js";
import { make, models } from "./geometry.js";
import { model3d } from "./folding/engine.js";
import { inspect } from "./folding/fit.js";
import { contacts } from "./folding/contact.js";

// Each integer position of the public slider. The reverse sequence evaluates
// the same function of t. Touching skins include scores and glued interfaces.
const stock = Number(process.argv[2] ?? 0.3);
if (!(stock >= 0.01 && stock <= 5)) throw Error("Expected stock in mm");
const auto = process.argv.includes("--auto");
const selected = process.argv
  .slice(3)
  .filter((k) => k !== "--auto" && k !== "--mixed");
let tested = 0,
  stopped = 0,
  failures = 0;
for (const [k, [, v]] of Object.entries(models)) {
  if (selected.length && !selected.includes(k)) continue;
  const m = model3d(
    k,
    v,
    auto
      ? forStock(k, v, {
          stock,
          tolerance: 0.1,
          innerStock:
            process.argv.includes("--mixed") && ["soma", "cuaderno"].includes(k)
              ? Math.min(0.3, stock)
              : undefined,
        })
      : make(k, v),
  );
  const report = inspect(m, stock, 0.1);
  const max = Math.round(report.limit * 100);
  const cross = new Set(),
    overlaps = new Set(),
    final = new Set();
  if (max < 100) stopped++;
  let skin = 0;
  for (let i = 0; i <= max; i++) {
    const fs = m.draw(i / 100, 0, stock);
    for (const { a, b, kind } of contacts(fs, stock)) {
      if (kind === "skin") {
        skin++;
        continue;
      }
      const id = a + "-" + b;
      if (kind === "cross") cross.add(id + "@" + i);
      else overlaps.add(id);
      if (i === max) final.add(id);
    }
    tested++;
  }
  if (cross.size || final.size) failures++;
  console.log(
    k,
    max,
    "cross",
    cross.size,
    "final",
    final.size,
    "layer pairs",
    overlaps.size,
    "skin",
    skin,
    [...cross, ...final].slice(0, 4).join(","),
  );
}
console.log({ stock, tested, stopped, failures });
if (failures) process.exitCode = 1;
