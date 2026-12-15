import { project, projects } from "./projects.js";
import { crafts, craft } from "./crafts.js";
import { stationery, makeStationery } from "./stationery.js";
import { equipment, requireFit } from "./packaging.js";
import { shapes } from "./shapes.js";
import { solids } from "./solids.js";
import { layout } from "./drawing.js";
export const extra = {};
const add = (k, title, fields, defaults, guide) =>
  (extra[k] = [title, defaults, guide, fields.split("|")]);
const wh = "Ancho|Fondo|Alto",
  cover = "|Alto tapa|Holgura",
  tabs = "Pega las pestañas por dentro de las caras contiguas.";
const rim =
  "Cierra cada banda por la pestaña corta y pega sus dientes bajo la base correspondiente. La pareja de mayor perímetro forma la tapa.";
add(
  "bolsa",
  "Bolsa de papel",
  wh + "|Dobladillo",
  [50, 32, 86, 12],
  "Dobla el borde superior hacia dentro. Une el lateral, hunde los fuelles y solapa las aletas inferiores, primero las cortas.",
);
add(
  "tarjetas",
  "Caja de tarjetas",
  wh + "|Lengüeta",
  [61, 18, 90, 14],
  "Pega el lateral. Recoge las aletas pequeñas e introduce las lengüetas en los extremos opuestos. La muesca facilita la apertura.",
);
add(
  "curva",
  "Caja curva",
  wh + "|Curva",
  [52, 28, 80, 4],
  "Marca los arcos con suavidad, curva las paredes y pega la costura siguiendo la curva. Encaja las lengüetas. Invierte el signo para cambiar la curvatura.",
);
add(
  "leche",
  "Cartón de leche",
  wh + "|Tejado",
  [42, 36, 68, 18],
  "Cierra el lateral y el fondo. Hunde los triángulos del tejado y pega la cresta. Solo para contenido seco.",
);
add(
  "asa",
  "Caja con asa",
  wh + "|Tejado",
  [55, 32, 60, 18],
  "Une el lateral, solapa la base y recoge los fuelles superiores. Pasa un cordón por las perforaciones de la cresta.",
);
add(
  "correo",
  "Sobre de envío",
  wh,
  [110, 70, 10],
  "Forma los cantos, pliega las alas laterales y pega el frente corto. Envuelve el contenido con la tapa larga y sella la punta.",
);
add(
  "expositor",
  "Expositor de sobremesa",
  wh + "|Frontal",
  [56, 65, 56, 22],
  "Levanta la trasera alta y el frente bajo. Une los laterales inclinados mediante las pestañas interiores.",
);
add(
  "baja",
  "Caja baja con bisagra",
  wh,
  [90, 60, 16],
  "Pega las cuatro esquinas de la bandeja. Dobla las aletas de la tapa hacia dentro y encaja el borde frontal.",
);
add(
  "encajable",
  "Bandeja encajable",
  wh + "|Apertura °",
  [85, 55, 25, 9],
  "Levanta las cuatro paredes inclinadas y pega las pestañas de las esquinas por dentro. Usa la misma inclinación para apilar varias bandejas.",
);
add(
  "trapecio",
  "Caja trapezoidal",
  wh + "|Ancho superior|Fondo superior",
  [50, 35, 32, 68, 48],
  "Pega las pestañas interiores de los cantos inclinados, pliega la tapa ancha sobre la boca e introduce la lengüeta.",
);
add(
  "paneles",
  "Caja de seis hojas",
  wh,
  [140, 96, 120],
  "Imprime los seis paneles. Alterna paredes anchas y estrechas, pégalas y encaja las dos bases por sus pestañas.",
);
add(
  "almohada",
  "Empaque de almohada",
  "Ancho plano|Largo|Arco|Muesca",
  [67, 90, 12, 11],
  "Marca las curvas sin cortar, pega el lateral y presiona los arcos hacia el interior, uno sobre otro.",
);
add(
  "separador",
  "Separador de celdas",
  "Ancho celda|Fondo celda|Alto|Columnas|Filas|Ranura",
  [32, 25, 20, 3, 4, 1],
  "Orienta las ranuras de una serie hacia arriba y las de la otra hacia abajo. Encaja las tiras a media altura. Ajusta el ancho de ranura al espesor del material.",
);
add(
  "inserto",
  "Bandeja acomodadora",
  wh + "|Ancho hueco|Fondo hueco|Profundidad|Muesca",
  [110, 75, 18, 69, 44, 12, 16],
  "Dobla los costados hacia abajo y el hueco hacia arriba. Pega las cuatro esquinas de cada pieza. Dobla las dos pestañas largas hacia fuera y pégalas bajo la ventana. Alinea los huecos con las dos muescas para poder sacar el objeto.",
);
add(
  "marco",
  "Marco de fotos",
  wh + "|Borde",
  [110, 80, 12, 15],
  "Vacía la ventana y pega las cuatro pestañas de las esquinas por dentro. Pliega los bordes biselados. Coloca la foto en la trasera suelta y fíjala con las pestañas, dejando un lado accesible.",
);
add(
  "cesta",
  "Cesta con tira",
  wh + "|Subida asa",
  [65, 48, 30, 45],
  "Pega las esquinas de la cesta y arquea la tira sobre el ancho. Pega ambos extremos por dentro.",
);
add(
  "etiqueta",
  "Etiqueta de regalo",
  "Ancho|Largo|Orificio",
  [44, 76, 5],
  "Extrae el círculo y pasa una cinta por el orificio.",
);
add(
  "farol",
  "Farol de papel",
  "Lado|Alto|Borde",
  [44, 92, 8],
  "Vacía las ventanas y cubre el interior con papel vegetal. Cierra la banda por la pestaña. Utiliza solo luz LED.",
);
for (const [id, name, v] of [
  ["ataud", "Ataúd", [46, 90, 18, 11, 1]],
  ["porcion", "Porción de pastel", [48, 76, 26, 17, 1]],
  ["corazon", "Caja corazón", [62, 54, 23, 12, 1.5]],
  ["huevo", "Caja con forma de huevo", [48, 68, 21, 12, 1, 25]],
  ["elipse", "Caja elíptica", [70, 48, 25, 14, 1]],
])
  add(
    id,
    name,
    wh + cover + (id === "huevo" ? "|Asimetría %" : ""),
    v,
    rim +
      (id === "corazon"
        ? " Alinea los pliegues con la hendidura y la punta."
        : ""),
  );
add(
  "rombo",
  "Caja romboidal",
  "Lado|Alto" + cover + "|Ángulo °",
  [42, 22, 10, 1, 65],
  rim,
);
add("redonda", "Caja redonda", "Diámetro|Alto" + cover, [56, 28, 14, 1], rim);
add(
  "poligonalTapa",
  "Polígono con tapa",
  "Diámetro|Alto" + cover + "|Lados",
  [58, 35, 15, 1, 7],
  rim,
);
add(
  "estrellaCaja",
  "Caja estrella",
  "Diámetro|Alto" + cover + "|Puntas",
  [66, 18, 10, 1.5, 5],
  rim + " Alterna pliegues entrantes y salientes.",
);
add(
  "explosiva",
  "Caja que explota",
  "Diámetro|Alto" + cover + "|Lados",
  [57, 36, 14, 1, 6],
  "Pega solo las pestañas de la tapa. Recoge los laterales de la base sin pegarlos y sujétalos con la tapa. Las paredes de la base se abren al quitarla.",
);
add(
  "poligonal",
  "Caja poligonal",
  "Diámetro|Alto|Lados",
  [62, 66, 6],
  "Une la banda y recoge las pestañas pequeñas. Fija un polígono como fondo y usa el opuesto como tapa abatible.",
);
add(
  "piramideRect",
  "Caja piramidal",
  wh,
  [58, 45, 54],
  "Cierra el abanico con la pestaña lateral. Abate el rectángulo como base y encaja la lengüeta en la cara opuesta para poder abrirlo.",
);
add(
  "piramideN",
  "Pirámide poligonal",
  "Diámetro|Alto|Lados",
  [66, 48, 7],
  "Reúne las caras por el vértice, cierra el abanico y abate la base. " + tabs,
);
add(
  "gema",
  "Gema",
  "Diámetro|Alto|Lados",
  [62, 74, 6],
  "Forma dos pirámides idénticas y une sus bocas, alineando los vértices. " +
    tabs,
);
add(
  "tronco",
  "Cono truncado",
  "Diámetro inferior|Diámetro superior|Alto",
  [74, 36, 76],
  "Enrolla el sector y pega la pestaña curva sobre el otro borde recto. Para una punta cerrada elige Cono.",
);
add(
  "inglete",
  "Tubo a inglete",
  "Diámetro|Largo|Corte inicial °|Corte final °|Giro °",
  [48, 78, 32, 18, 65],
  "Curva la tira y pega la pestaña sobre el otro extremo recto. El giro desplaza la segunda inclinación alrededor del eje.",
);
add(
  "conoSesgado",
  "Cono a inglete",
  "Diámetro inferior|Diámetro superior|Alto|Corte inicial °|Corte final °|Giro °",
  [70, 32, 66, 12, -16, 45],
  "Curva la pestaña y pégala sobre el otro borde recto. Los diámetros se miden antes de inclinar los dos planos.",
);
add(
  "esfera",
  "Esfera por gajos",
  "Diámetro|Gajos|Tramos",
  [65, 8, 12],
  "Dobla ligeramente por las latitudes y pega las pestañas bajo el gajo siguiente, desde el ecuador hacia los polos. Es una aproximación facetada.",
);
add(
  "estrella3d",
  "Estrella con relieve",
  "Diámetro exterior|Diámetro interior|Relieve total|Puntas",
  [95, 44, 35, 5],
  "Pliega cada punta por la cresta. Pega las pestañas cortas hasta formar dos estrellas y une sus perímetros con las pestañas restantes.",
);
add(
  "oblicuo",
  "Paralelepípedo",
  "Arista A|Arista B|Arista C|Ángulo AB °|Ángulo AC °|Ángulo BC °",
  [42, 31, 55, 75, 78, 85],
  "Cada pareja forma caras opuestas AB, AC y BC. Reúne en un vértice los tres ángulos indicados y pega las pestañas bajo las caras restantes.",
);
for (const [id, name, w] of [
  ["cubo", "Cubo", 40],
  ["tetraedro", "Tetraedro", 65],
  ["octaedro", "Octaedro", 44],
  ["dodecaedro", "Dodecaedro", 22],
  ["icosaedro", "Icosaedro", 38],
  ["soma", "Cubo Soma", 12],
]) {
  add(
    id,
    name,
    "Arista",
    [w],
    (id === "soma"
      ? "Monta los siete policubos y combínalos en un cubo 3 × 3 × 3. Invierte los pliegues naranjas. "
      : "Pliega todas las caras hacia dentro. ") +
      "Une cada par de bordes del mismo número con su pestaña por dentro de la pieza.",
  );
}
Object.assign(extra, stationery);
export function dimension(name) {
  const count = {
    Páginas: [2, 24],
    Puntas: [3, 24],
    Lados: [3, 24],
    Columnas: [2, 12],
    Filas: [2, 12],
    Gajos: [4, 32],
    Tramos: [4, 48],
  }[name];
  if (count) return [...count, true];
  if (name.endsWith("°"))
    return name === "Giro °"
      ? [-360, 360]
      : name.startsWith("Corte")
        ? [-75, 75]
        : name === "Apertura °"
          ? [1, 45]
          : [20, 160];
  if (name.endsWith("%")) return [0, 50];
  if (name === "Ranura" || name === "Holgura") return [0.1, 100, false, true];
  if (name === "Curva") return [-100, 100, false, true];
  if (
    [
      "Pestaña",
      "Solape",
      "Muesca",
      "Borde",
      "Orificio",
      "Arco",
      "Profundidad",
      "Lengüeta",
      "Tejado",
      "Dobladillo",
      "Alto tapa",
      "Frontal",
    ].includes(name)
  )
    return [1, 500, false, true];
  return [10, 1000, false, true];
}
Object.assign(extra, crafts, projects);
export function generate(k, v, profile) {
  if (k === "popup")
    requireFit(v[2] * 2.25 < v[1], "Reduce la profundidad del escalón.");
  if (k === "multicapa")
    requireFit(v[2] <= v[1], "La tapa no debe superar la altura.");
  if (k === "cuaderno")
    requireFit(v[2] < v[0] * 0.5, "Reduce el fondo del lomo.");
  if (k === "maleta" && !profile)
    requireFit(v[3] < v[2] * 0.08, "Reduce la holgura de la maleta.");
  const pieces =
    project(k, v, profile) ||
    craft(k, v, profile) ||
    makeStationery(k, v, profile) ||
    solids(k, v[0]) ||
    shapes(k, v, profile) ||
    equipment(k, v, profile);
  const g = layout(pieces);
  requireFit(
    Math.max(g.width, g.height) < 5000,
    "Reduce las medidas para que el desarrollo no supere 5 metros.",
  );
  if (k === "paneles") g.separate = true;
  return g;
}
