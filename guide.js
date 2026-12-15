import { forStock } from "./material.js";
import { models, labels } from "./geometry.js";
import { dimension } from "./catalog.js";
import { coverage } from "./coverage.js";
import { writeFile } from "node:fs/promises";
const ref = Object.fromEntries(
  Object.entries(coverage).flatMap(([slug, ids]) =>
    ids.split(" ").map((id) => [id, slug]),
  ),
);
let table =
  "# Guía de las plantillas de Pliega\n\nLos planos están ajustados a papel de 0,30 mm y reserva de 0,10 mm. Las medidas de las cajas son interiores nominales y las holguras son mínimos por lado. Usa el editor para otros grosores. Los diseños y las instrucciones de montaje originales se ofrecen bajo CC0 1.0, en la medida permitida por ley. Recorta por la línea continua y pliega por la discontinua. Imprime al 100 % y prueba el ajuste con papel antes de cortar cartulina. Las piezas numeradas se unen por parejas en cada sólido.\n\n";
for (const [id, [title, v, guide]] of Object.entries(models)) {
  table +=
    "## " +
    title +
    "\n\nArchivo `" +
    id +
    "` · [Editar medidas](https://templatemaker.dovaldev.com/?modelo=" +
    id +
    ")\n\n";
  table +=
    labels(id)
      .map(
        (l, i) =>
          l +
          " " +
          (l === "Ranura"
            ? +forStock(id, v).adjustment.values[i].toFixed(6)
            : v[i]) +
          (dimension(l)[3] ? " mm" : ""),
      )
      .join(" · ") +
    "\n\n" +
    guide +
    "\n\n";
}
await writeFile("GUIA.md", table.trim() + "\n");
let list =
  "# Comparación funcional\n\nSe revisaron las 40 categorías públicas del catálogo español de Templatemaker.nl. Esta tabla identifica las familias y sus equivalentes de Pliega. Los cinco sólidos platónicos tienen entradas independientes. Los trazados, cierres, rangos y opciones de exportación pueden diferir. No se incluyen los archivos de referencia.\n\n| Familia consultada | Diseño propio | Vista editable |\n|---|---|---|\n";
for (const [id, [name]] of Object.entries(models)) {
  list +=
    "| " +
    (ref[id]
      ? "[" + ref[id] + "](https://www.templatemaker.nl/es/" + ref[id] + "/)"
      : "Adicional") +
    " | [" +
    name +
    "](plantillas/" +
    id +
    ".svg) | [Abrir](https://templatemaker.dovaldev.com/?modelo=" +
    id +
    ") |\n";
}
await writeFile("CATALOGO.md", list);
