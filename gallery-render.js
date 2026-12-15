import { models, make } from "./geometry.js";
import { model3d } from "./folding/engine.js";
import { paint } from "./folding/render.js";
import { placement } from "./paper.js";
import { meadow } from "./meadow.js";
const colors = [
  "#bc5b69",
  "#6c9881",
  "#d4904e",
  "#638f9a",
  "#ae7990",
  "#ce7154",
];
function paper(n) {
  const c = document.createElement("canvas");
  c.width = c.height = 160;
  const ctx = c.getContext("2d");
  ctx.fillStyle = colors[n % 6];
  ctx.fillRect(0, 0, 160, 160);
  ctx.fillStyle = "#fff6e8aa";
  if (n % 3 === 0) {
    for (let x = 0; x < 160; x += 40)
      for (let y = 0; y < 160; y += 40) {
        ctx.beginPath();
        ctx.arc(x + 10 + (y % 80) / 2, y + 20, 5, 0, 2 * Math.PI);
        ctx.fill();
      }
  } else if (n % 3 === 1) {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 160; i += 40) {
      ctx.fillRect(0, i, 160, 18);
      ctx.fillRect(i, 0, 18, 160);
    }
  } else {
    ctx.globalAlpha = 0.52;
    for (let i = 0; i < 160; i += 32) ctx.fillRect(i, 0, 7, 160);
  }
  return {
    pixels: ctx.getImageData(0, 0, 160, 160).data,
    width: 160,
    height: 160,
  };
}
const flowers = meadow();
export function render(k, n) {
  const c = document.createElement("canvas");
  c.style = "width:240px;height:176px";
  document.body.append(c);
  const v = models[k][1],
    g = make(k, v),
    model = model3d(k, v, g);
  const floral = [
    "casita",
    "mochila",
    "petalos",
    "carrusel",
    "bolso",
    "cuaderno",
    "tapa",
    "huevo",
    "sobre",
    "corazon",
    "album",
    "bolsa",
    "encajable",
  ].includes(k);
  const img = floral ? flowers : paper(n);
  const tx = {
    ...img,
    repeat: true,
    ...placement(g, img, floral ? 140 : 48, 0, 0, 0),
  };
  const uv = model
    .draw(0)
    .map((f) => [...f.points, ...f.holes.flat()].map((p) => tx.uv(p)));
  const [t, az, el] = {
    mochila: [1, Math.PI + 0.62, 0.49],
    maleta: [0.89, Math.PI + 0.41, 0.62],
    multicapa: [0.51, 0.4, 0.85],
    adviento: [1, Math.PI + 0.48, 0.42],
    popup: [1, 0.25, 0.58],
    caramelo: [1, 0.54, 0.34],
    carrusel: [1, 0.5, 0.37],
    cuaderno: [0.75, 0.3, 0.76],
    explosiva: [0.89, 0.52, 0.52],
    album: [0.7, 0.32, 0.88],
    sobre: [0.72, 0.1, 1.25],
    libro: [0.84, 0.44, 0.75],
    diario: [0.57, 0.34, 0.92],
    etiqueta: [1, -0.38, 1.55],
    bolsillo: [0.88, 0.18, 1.35],
    mesa: [1, 0.34, 0.5],
    almohada: [1, -0.46, 1.03],
    casita: [1, 0.62, 0.48],
    estrella: [1, 0.27, 1.2],
  }[k] || [1, 0.57, 0.67];
  paint(c, model.draw(t, 0, 0.3), 0.3, az, el, 1.08, tx, uv);
  const out = document.createElement("canvas");
  out.width = 240;
  out.height = 176;
  const ctx = out.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(c, 0, 0, 240, 176);
  c.remove();
  return out.toDataURL("image/webp", 0.92);
}
