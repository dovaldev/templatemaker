import { forStock } from "./material.js";
import { templates, fields } from "./english.js";
import { models, labels } from "./geometry.js";
import { dimension } from "./catalog.js";
import { svg, dxf, pdf, sheet } from "./files.js";
import { writeFile, mkdir, copyFile } from "node:fs/promises";
import { display } from "./locale.js";
const dest = process.argv[2];
if (!dest) throw Error("Specify a new output directory");
await mkdir(dest);
let guide =
  "# Pliega · US Letter templates\n\nPrint at 100% (actual size). Turn off Fit to page. Cut the solid lines, score the dashed lines, and reverse the orange folds. Join matching numbers where present. Auto-fit uses 0.30 mm stock and 0.10 mm allowance. Box sizes are nominal inside dimensions. Clearances are minima per side. Customize in the editor for other stock. Millimeter values are exact and displayed inch equivalents are rounded. Test the fit on your own stock before making multiple copies. The original patterns and instructions are released under CC0 1.0 to the extent allowed by law.\n\n";
for (const [id, [title, text]] of Object.entries(templates)) {
  const filename = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const v = models[id][1].slice(),
    g = forStock(id, v);
  if (id === "separador") v[5] = display(g.adjustment.values[5], "mm");
  const sizes = labels(id).map(
    (field, i) =>
      fields[field] +
      " " +
      v[i] +
      (dimension(field)[3] ? " mm (" + display(v[i], "in") + " in)" : ""),
  );
  guide +=
    "## " +
    title +
    "\n\n" +
    filename +
    " · [Customize](https://templatemaker.dovaldev.com/?modelo=" +
    id +
    ")\n\n" +
    sizes.join(" · ") +
    "\n\n" +
    text +
    "\n\n";
  for (const [ext, data] of Object.entries({
    pdf: await pdf(g, sheet(g, "Carta")),
    svg: svg(g),
    dxf: dxf(g),
  }))
    await writeFile(dest + "/" + filename + "." + ext, data, { flag: "wx" });
}
await writeFile(dest + "/GUIDE.md", guide.trim() + "\n");
await copyFile("public/licenses/CC0.txt", dest + "/CC0.txt");
