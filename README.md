# Pliega

[Crear una plantilla](https://templatemaker.dovaldev.com/) · [Abrir las 12 plantillas en SVG, PDF y DXF](plantillas/)

Generador en español de cajas, sobres, bandejas, fundas y figuras de papel. El cálculo y la exportación se hacen en el navegador. El botón Compartir copia una URL que contiene las medidas, el modelo, la unidad y el papel. No necesitas una cuenta.

## Libertad para usar los diseños

DovalDev dedica mediante [CC0 1.0 Universal](public/licenses/CC0.txt) todos los diseños originales de las plantillas, su geometría como diseño y los archivos resultantes, incluidos los ejemplos en `plantillas/`, al dominio público en la medida permitida por ley. Puedes imprimirlos, modificarlos, redistribuirlos y venderlos, incluso sin atribución. No se impone la licencia del programa a los resultados. La dedicación no afecta a derechos ajenos sobre material que añadas.

El código fuente y las ilustraciones de la interfaz se ofrecen bajo [MIT](LICENSE). Conserva el aviso de copyright y la licencia al redistribuir el software. El programa utiliza [pdf-lib](https://github.com/Hopding/pdf-lib), [Lucide](https://lucide.dev/) y [Manrope](https://github.com/sharanda/manrope). Sus [avisos de licencia](public/licenses/) se incluyen en el sitio. Las plantillas se construyen matemáticamente en geometry.js con diseños propios.

## Uso

1. Elige un modelo, introduce las dimensiones del objeto en mm, cm o pulgadas y revisa el tamaño desplegado en mm.
2. Imprime el PDF al 100 %. Se reservan 7 mm de margen por lado. Si no cabe, cambia de papel o elige Libre para obtener una página personalizada. El SVG lleva 1 mm de margen. En DXF usa milímetros y asigna las capas cut y fold a corte y hendido respectivamente.
3. Recorta las líneas continuas y pliega las discontinuas siguiendo la guía del modelo. Haz una prueba en papel antes de usar cartulina. Las medidas son nominales y no compensan automáticamente el grosor ni el ancho del corte. El cono usa segmentos rectos cortos para aproximar el arco.

## Desarrollo y alojamiento

Con Node.js 22.23 o compatible, ejecuta `npm ci`, `npm test` y `npm run build`. Sirve solo el contenido de dist/ en cualquier servidor estático. Para desarrollar usa `npx vite`. Para regenerar los ejemplos usa `node samples.js`.

Para la prueba de descargas, abre `npx vite preview` y ejecuta `node smoke.mjs` en otra terminal con Google Chrome instalado. Los archivos se guardan en una carpeta temporal. Puedes pasar la URL de otra instalación como argumento.

Para añadir modelos, define las medidas y caras en geometry.js, añade una ilustración en art.js y pruebas en geometry.test.js. Cada cara comparte sus aristas de pliegue con la adyacente. Aporta únicamente diseños propios que puedas dedicar a CC0 y código compatible con MIT.
