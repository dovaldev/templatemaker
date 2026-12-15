import { build } from "vite";
import { readFile, writeFile, copyFile } from "node:fs/promises";
import { resolve } from "node:path";
const outDir = resolve("dist-collection/scrapbujo-pliega");
await build({
  publicDir: false,
  build: {
    outDir,
    emptyOutDir: true,
    lib: {
      entry: "collection-viewer/viewer.js",
      name: "PaperViewer",
      formats: ["iife"],
      fileName: () => "viewer.js",
    },
  },
});
for (const file of ["scrapbujo-pliega.php", "frame.html"])
  await copyFile("collection-viewer/" + file, outDir + "/" + file);
const notices = await Promise.all(
  ["LICENSE", "public/licenses/three.txt", "public/licenses/earcut.txt"].map(
    (f) => readFile(f, "utf8"),
  ),
);
await writeFile(outDir + "/licenses.txt", notices.join("\n\n"));
