import { forStock } from "./material.js";
import { models } from "./geometry.js";
import { svg, dxf, sheet, pdf } from "./files.js";
import { mkdir, writeFile } from "node:fs/promises";
await mkdir("plantillas", { recursive: true });
for (const [id, [, values]] of Object.entries(models)) {
  const g = forStock(id, values);
  for (const [ext, data] of Object.entries({
    svg: svg(g),
    dxf: dxf(g),
    pdf: await pdf(g, sheet(g, "A4")),
  }))
    await writeFile("plantillas/" + id + "." + ext, data);
}
