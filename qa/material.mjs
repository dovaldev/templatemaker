import { models } from "../geometry.js";
import { forStock } from "../material.js";
for (const [k, [, v]] of Object.entries(models))
  for (const stock of [0.1, 0.3, 0.6, 1.2, 5]) {
    const { faces, cut, fold } = forStock(k, v, { stock, tolerance: 0.1 });
    console.log(JSON.stringify({ k, values: [...v, stock], faces, cut, fold }));
  }
