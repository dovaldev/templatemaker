// Expected integral seams, by model, at the shipped measurements.
// Legacy templates already contain their tabs in the original panel list.
export const added = {
  cono: 1,
  encajable: 4,
  trapecio: 4,
  inserto: 10,
  marco: 4,
  piramideRect: 1,
  piramideN: 7,
  gema: 8,
  tronco: 1,
  inglete: 1,
  conoSesgado: 1,
  esfera: 96,
  estrella3d: 20,
  oblicuo: 12,
  cubo: 7,
  tetraedro: 3,
  octaedro: 5,
  dodecaedro: 19,
  icosaedro: 11,
  soma: 129,
  mochila: 12,
  bolso: 4,
  maleta: 10,
  multicapa: 4,
  mariposa: 4,
  adviento: 120,
  caramelo: 1,
  carrusel: 28,
  cuaderno: 7,
};
export const methods = {};
for (const [how, list] of Object.entries({
  "Fold only": "estrella botella album",
  "Ribbon or thread": "etiqueta diario petalos",
  "Interlocking slots": "separador",
  "Glued overlap": "sobre bolsa leche asa correo",
  "Existing glue tabs":
    "caja tapa bandeja funda prisma hexagono piramide cilindro cajon tarjetas curva expositor baja paneles almohada cesta farol poligonal faja mesa bolsillo esquinas casita castillo libro vitrina popup fortaleza",
  "Existing band and rim tabs":
    "ataud porcion corazon huevo elipse rombo redonda poligonalTapa estrellaCaja",
  "Existing lid tabs only": "explosiva",
}))
  for (const key of list.split(" ")) methods[key] = how;
for (const key of Object.keys(added)) methods[key] = "Added glue tabs";
Object.assign(methods, {
  multicapa: "Lid tabs and stacked bases",
  cuaderno: "Pocket and band tabs with sewn spine",
  carrusel: "Post and roof tabs with rotating pin",
  mariposa: "Wall tabs with ribbon closure",
  caramelo: "Seam tab with tied ends",
  marco: "Corner tabs with open photo slot",
  piramideRect: "Side tab with tuck base",
});
