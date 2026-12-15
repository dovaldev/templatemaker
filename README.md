# Pliega

[Open in US English](https://templatemaker.dovaldev.com/) · [Español](https://templatemaker.dovaldev.com/?lang=es) · [Try floral paper in 3D](https://templatemaker.dovaldev.com/?modelo=explosiva&sample=meadow&vista=3d) · [Download US Letter templates and English instructions](https://github.com/dovaldev/templatemaker/releases/download/v3.7.1/Pliega-US-Letter-CC0.zip)

In the 3D view, open **Paper Craft Studio**. Load up to 12 local papers, select a panel or the whole model, then choose a swatch. Use the side selector to decorate the two sides independently. Curved panels are grouped by surface. Mix papers, undo changes or add a repeating color and text pattern. Studio changes are preview-only and are cleared on reload.

Create and fold 79 paper templates in your browser. The default is US English, inches, and US Letter. Switch between inches, centimeters, and millimeters without rescaling the design. Values in share links use millimeters. The printed size depends on printing at 100% without page fitting. SVG and DXF use millimeters. The code is MIT licensed and the original template designs and floral demo are CC0. Your own artwork retains its existing rights.

Only the built-in pattern and its settings can travel in a link. Local images are not sent to the server or included in downloads. Changing language reloads the editor and clears local images. To make a private PNG preview, run `npm ci`, `npm run build`, then `node local-preview.mjs paper.jpg preview.png explosiva` with Chrome installed. The preview command uses an offline browser context and reads the build locally. Keep personal files outside the repository. Review the rendered content before sharing.

Run `node units.mjs` with the preview server running to check physical units, paper sizes, language switching, and sample links. To generate the English download, run `node us-catalog.mjs ../letter-templates` with a new output directory.

### Auto-fit to paper

With auto-fit on, box inputs describe the nominal interior between the main faces. For example, the 68 × 96 × 18 mm book box uses 69.2 × 97.2 × 19.2 mm between folds for 1.2 mm stock. The separate layout readout, 3D assembly and PDF, SVG and DXF files use the same adjusted dimensions. Disable auto-fit for direct fold-to-fold measurements. Shared links save this setting, the original inputs, thickness and allowance.

The bundled examples use 0.30 mm paper and 0.10 mm allowance. Opposing walls add one sheet thickness to the score span. An open tray adds half a thickness above its floor. Tab shoulders are relieved within their available length. Lids and drawer sleeves allow two layers, the cutting allowance and 0.05 mm of running clearance, respecting larger user minima. Curved lid clearance is sampled on the actual outline. Divider slots allow the stock plus allowance and 0.02 mm, with a 0.1 mm minimum. These are geometric estimates. Local overlaps, elastic folds and curved surfaces can reduce usable space. Flat designs without mating surfaces keep their nominal size.

Run `node qa/material.mjs | python3 qa/check.py` with Shapely 2 to check the plans at five thicknesses. Append `--auto` to `node qa/measurements.mjs` to exercise custom measurements.

### Glue tabs and assembly checks

At the default measurements, 29 designs now have 534 additional glue tabs in their cut files and animated previews. To see the flat pattern, [open the cube](https://templatemaker.dovaldev.com/?modelo=cubo&vista=3d) and choose **Unfold**. Glue the tabs to the matching faces. Leave moving parts free and follow the individual instructions for slots, ribbon or stitching.

Run `node qa/tab-audit.mjs` for the [joining method of each design](https://github.com/dovaldev/templatemaker/releases/download/v3.7.1/tab-audit.csv). The new tab count excludes existing tabs. Run `node collision-audit.mjs 0.3 --auto` to repeat the slider check at 0.3 mm. The [full report](https://github.com/dovaldev/templatemaker/releases/download/v3.7.1/assembly-audit.csv) lists every tested thickness, the last allowed position, transverse crossings, temporary parallel overlaps and surface contacts. Stopped assemblies did not reach closure. These are sampled simulations. Test a print at actual size before cutting a batch.

## Español

[Crear una plantilla](https://templatemaker.dovaldev.com/) · [Abrir las 79 plantillas en SVG, PDF y DXF](plantillas/)

[Descargar ZIP CC0](https://github.com/dovaldev/templatemaker/releases/download/v3.7.1/Pliega-CC0.zip) · [Guía de montaje](GUIA.md) · [Comparación de las 40 familias](CATALOGO.md) · [Créditos y licencias](https://templatemaker.dovaldev.com/creditos.html)

Generador en español de cajas, sobres, bandejas, fundas y figuras de papel. El cálculo y la exportación se hacen en el navegador. El botón Compartir copia una URL que contiene las medidas, el modelo, la unidad, el papel y la pieza seleccionada. No necesitas una cuenta.

## Probar un papel decorativo

En Plano 2D pulsa **Subir papel** y elige una imagen JPG, PNG o WebP de hasta 30 MB. Arrastra la imagen o usa las flechas para desplazarla en milímetros. Mayús multiplica el paso por diez. Ajusta tamaño y giro. Desactiva Repetir para colocar un motivo único. En Montaje 3D verás el mismo patrón durante el plegado. El reverso muestra el motivo reflejado. Las piezas individuales conservan su posición dentro del plano completo.

El navegador genera una muestra de hasta 2048 píxeles por lado sobre fondo blanco. No envía la imagen al servidor ni la guarda al recargar. Los enlaces y los archivos descargados siguen conteniendo solo la plantilla. La licencia de los diseños no cambia los derechos de la imagen aportada. Con el servidor de vista previa activo, ejecuta `node paper-preview.mjs` para probar el recorrido en Chrome.

## Montaje 3D y espesor

Abre la [caja que explota en 3D](https://templatemaker.dovaldev.com/?modelo=explosiva&vista=3d) y pulsa Desmontar o Montar. Puedes pausar, recorrer el movimiento con el deslizador, girar con el ratón, el dedo o las flechas, separar piezas y cambiar el zoom. La etiqueta de regalo es plana. En la vista 3D, Compartir también conserva grosor y reserva.

[Three.js](https://github.com/mrdoob/three.js) proporciona las transformaciones y rotaciones en el espacio. [Earcut](https://github.com/mapbox/earcut) triangula las caras y los orificios. El visor dibuja los dos lados y los cantos en un canvas con un búfer de profundidad propio. Funciona sin WebGL. El código de montaje y las pruebas están en este repositorio. El solucionador de Soma puede regenerar las posiciones mediante `node folding/solve.mjs > folding/solution.json`.

El grosor inicial de 0,30 mm y la reserva de 0,10 mm son ejemplos. Para estimar el espesor, mide diez hojas juntas y divide por diez. La reserva es una tolerancia adicional elegida por el usuario. Con el ajuste automático activo, introduce medidas interiores nominales para las cajas. El plano, la simulación y las descargas se recalculan con el grosor. La holgura introducida es un mínimo por lado. Desactiva el ajuste para indicar distancias entre pliegues directamente.

- Para tapas se compara la separación mínima lateral de los perfiles montados con el espesor de dos medias paredes y una capa extra por la unión interior. En el cajón se usa el juego de la funda por lado con la misma reserva de material.
- El separador compara cada cruce de ranuras y descuenta una hoja del ancho. El inserto compara la profundidad del fondo con la altura disponible. El visor da un margen numérico en estos 14 modelos. En los demás, indica qué medidas o uniones se han comprobado.
- Las pruebas geométricas comparan los bordes seleccionados de cada cuerpo con sus aberturas previstas en la superficie media, antes de añadir espesor. En la almohada solo se comparan las costuras longitudinales. En diseños curvos, pestañas, fuelles y cierres superpuestos, la animación es aproximada. El recorrido ilustra el montaje y puede atravesar otras caras. No certifica la ausencia de colisiones ni modela la elasticidad, el hendido, el adhesivo o las tolerancias de la máquina. Comprueba el resultado en el material definitivo al 100 %.

Ejecuta `node qa/measurements.mjs | node qa/assembly.mjs` con pipefail activo para revisar los modelos en tres estados. Con el sitio servido, `node preview3d.mjs` prueba el visor en Chrome y acepta una URL como argumento.

## Libertad para usar los diseños

DovalDev dedica mediante [CC0 1.0 Universal](public/licenses/CC0.txt) todos los diseños originales de las plantillas, su geometría como diseño y los archivos resultantes, incluidos los ejemplos en `plantillas/`, al dominio público en la medida permitida por ley. Puedes imprimirlos, modificarlos, redistribuirlos y venderlos, incluso sin atribución. No se impone la licencia del programa a los resultados. La dedicación no afecta a derechos ajenos sobre material que añadas.

El código fuente y las ilustraciones de la interfaz se ofrecen bajo [MIT](LICENSE). Conserva el aviso de copyright y la licencia al redistribuir el software. El programa utiliza [pdf-lib](https://github.com/Hopding/pdf-lib), [Lucide](https://lucide.dev/) y [Manrope](https://github.com/sharanda/manrope). Sus [avisos de licencia](public/licenses/) se incluyen en el sitio. Las plantillas se construyen matemáticamente con diseños propios en geometry.js, packaging.js, shapes.js, stationery.js y solids.js. El catálogo incluye modelos independientes para los cinco sólidos platónicos y piezas para formar el cubo Soma.

## Papelería y piezas individuales

En Papelería y eventos encontrarás un miniálbum, un bolsillo, cuatro esquineras, una tarjeta de mesa, una faja para tarros y un colgador de botella. En modelos con varias piezas, elige Conjunto para descargarlas todas o selecciona una pieza para reimprimirla. El enlace compartido conserva la elección. La comprobación de tamaño usa solo la pieza seleccionada.

## Procedencia

El [inventario de créditos](public/creditos.html) identifica bibliotecas, autores, versiones y referencias. Se consultaron las categorías y se compararon ejemplos de Templatemaker.nl de forma privada. Se buscaron ideas de usos en Creative Fabrica y Print and Fridge. Ninguno de sus troqueles, archivos o imágenes se redistribuye. Los ajustes, uniones y formatos de Pliega son propios. Los nombres de las páginas externas en coverage.js identifican los tipos comparados.

Para publicar una copia del sitio conserva la carpeta licenses y creditos.html junto a los recursos compilados. El ZIP de diseños contiene los trazados, la guía y la dedicación CC0. El código y las dependencias se distribuyen por separado.

## Uso

1. Elige un modelo, introduce las dimensiones del objeto en mm, cm o pulgadas y revisa el tamaño desplegado en mm.
2. Imprime el PDF al 100 %. Se reservan 7 mm de margen por lado. Si no cabe, cambia de papel o elige Libre para obtener una página personalizada. El SVG lleva 1 mm de margen. En DXF usa milímetros y asigna las capas cut y fold a corte y hendido respectivamente. La capa reverse del Soma y del miniálbum marca pliegues inversos, en naranja en PDF. La numeración de montaje aparece en PDF y en la vista previa para que el plotter no corte los números.
3. Recorta las líneas continuas y pliega las discontinuas siguiendo la guía del modelo. Haz una prueba en papel antes de usar cartulina. El ajuste es aproximado en superficies curvas y solapes. El ancho de corte depende de tu herramienta. Las curvas se aproximan mediante segmentos cortos. La esfera se monta por gajos y es facetada. Algunas figuras requieren cinta o pegamento.
4. Para diseños grandes puedes elegir Mosaico A4. Recorta cada marco gris y une los bordes en el orden de fila y columna sin solaparlos. El límite es de 120 hojas. Los modelos con varias piezas también admiten páginas independientes si cada pieza cabe en el papel elegido.

## Desarrollo y alojamiento

Con Node.js 22.23 o compatible, ejecuta `npm ci`, `npm test` y `npm run build`. Sirve solo el contenido de dist/ en cualquier servidor estático. Para desarrollar usa `npx vite`. Para regenerar los ejemplos usa `node samples.js`. Regenera las dos guías con `node guide.js`.

Para la prueba de descargas, abre `npx vite preview` y ejecuta `node smoke.mjs` en otra terminal con Google Chrome instalado. Los archivos se guardan en una carpeta temporal. Puedes pasar la URL de otra instalación como argumento.

Para añadir modelos, define sus medidas en catalog.js, añade sus caras en el módulo de geometría, asígnale una categoría en app.js y amplía geometry.test.js y smoke.mjs. La galería puede usar el desarrollo real como miniatura. Cada cara comparte sus aristas de pliegue con la adyacente. Aporta únicamente diseños propios que puedas dedicar a CC0 y código compatible con MIT.

Para comprobar que Chrome y Node producen los mismos SVG y DXF, ejecuta `node consistency.mjs` con el servidor de vista previa activo. También admite una URL de despliegue. Los PDF se guardan para comparar su renderizado, ya que las fechas de generación pueden diferir.

## Comprobaciones de geometría y descarga

Con la vista previa activa, ejecuta `node pieces.mjs` para comprobar los archivos de piezas individuales, el enlace compartido y el tamaño de papel. También admite como argumento la dirección de una instalación.

Para repetir la prueba geométrica independiente, instala [Shapely](https://github.com/shapely/shapely) 2.x en un entorno de Python separado. Ejecuta `node qa/measurements.mjs | python3 qa/check.py` con `pipefail` activado. El generador usa una semilla fija y ensaya límites, valores fuera de rango y combinaciones de medidas. El verificador revisa caras, solapamientos, cierres y cruces de corte. Los pliegues de los fuelles pueden cruzarse. Esta prueba plana no evalúa el grosor ni sustituye una prueba física de montaje.

## 3D assembly checks

Run `npm test` for component and regression tests. Run `node collision-audit.mjs 0.3 --auto` for all slider positions at 0.3 mm, or append model IDs to limit the run. The default dimensions, 0.1 mm allowance and selected stock are used. A stopped preview is a failed fit at that thickness. The stop position is a conservative assembly stage, not a measured point of first contact.

The audit triangulates panels around cutouts and tests triangular prisms. It reports transverse crossings, parallel layer contacts and other skin contacts separately. The last category includes creases and butt joints. Intermediate layer contacts can occur while flaps are being stacked. Neither category alone proves a panel has passed through another. The audit fails on a transverse crossing at a sampled position or an unresolved parallel overlap at the last displayed position. It does not certify continuous motion, adhesive thickness, paper compression, bend radii or physical print tolerances. Print one test copy at actual size.

### Thick board

With auto-fit on, the house uses deeper tabs where the windows allow it. The suitcase gets a longer lid skirt, and the carousel uses wider posts when needed. The 3D star, oblique solid, octahedron, icosahedron, carousel and Soma cube use extra space at tab ends to clear adjacent folds. The downloadable bundles still use 0.30 mm stock. Use the editor to generate other thicknesses.

With 5 mm selected, auto-fit enables **Use thinner paper** on two designs. The second thickness defaults to 0.30 mm. Turn it off to test uniform board and see the closure warning for the default sizes.

- [Soma cube](https://templatemaker.dovaldev.com/?modelo=soma&unidad=mm&grosor=5&mixto=1&interior=0.3&vista=3d) keeps the 12 mm module and the 7 mm space between opposing 5 mm faces. Cut the seven block nets on 5 mm stock. Cut the 129 separate joining strips on 0.30 mm paper. Each PDF block sheet is followed by its strip sheet. Keep them together, since numbering restarts on each block. Fold blue lines, reverse orange folds and leave unscored strips flat. Match the number to both edges. Glue one wing inside the first face and the other inside the matching face as you close the net. At a square convex corner, set the strip crease 2.65 mm in from the edge. For a reflex corner, let it extend 2.65 mm past the edge. Rigid board may require beveled folds. Test a single block first.
- [Journal](https://templatemaker.dovaldev.com/?modelo=cuaderno&unidad=mm&grosor=5&mixto=1&interior=0.3&vista=3d) keeps 14 mm free between covers. Use 5 mm for piece 1 and 0.30 mm for pieces 2–6, including the band. The 19 mm score spacing includes the two half-thicknesses. Standard paper sizes print pieces separately. With tiled output, transfer the outlines to the indicated materials.

Run `node collision-audit.mjs 5 --auto --mixed` and `node qa/material.mjs --mixed | python3 qa/check.py` to reproduce the mixed checks. Omit `--mixed` for uniform stock.
