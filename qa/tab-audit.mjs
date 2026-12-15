import { models } from "../geometry.js";
import { forStock } from "../material.js";
import { added, methods } from "./joins.js";
import { templates } from "../english.js";
import assert from "node:assert/strict";
console.log("model,title,assembly,new_tabs,parts,fold_lines,cut_segments");
for (const [k, [, v]] of Object.entries(models)) {
  const g = forStock(k, v),
    parts = g.parts || [g],
    count = parts.reduce((s, p) => s + (p.glue?.length || 0), 0);
  assert.ok(methods[k]);
  assert.equal(count, added[k] || 0);
  console.log(
    [
      k,
      templates[k][0],
      methods[k],
      count,
      parts.length,
      g.fold.length,
      g.cut.length,
    ].join(","),
  );
}
