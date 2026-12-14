import { paperEditor } from "./paper.js";
import { art } from "./art.js";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import { createIcons, Scan, RotateCcw, Download, Link2, CodeXml } from "lucide";
import { models, labels, make } from "./geometry.js";
import { svg, dxf, pdf, sheet } from "./files.js";
import { dimension } from "./catalog.js";
const categories = {
  "Papelería y eventos": "botella faja mesa album bolsillo esquinas",
  "Cajas y envases":
    "caja tapa tarjetas curva cajon baja almohada paneles trapecio funda",
  "Regalos y fiesta":
    "corazon ataud porcion huevo estrellaCaja explosiva leche asa cesta etiqueta farol",
  "Sobres y bolsas": "sobre correo bolsa",
  Organización: "bandeja separador marco inserto encajable expositor",
  "Cajas geométricas":
    "prisma hexagono rombo redonda elipse poligonal poligonalTapa",
  "Sólidos y adornos":
    "piramide piramideRect piramideN oblicuo tetraedro cubo octaedro dodecaedro icosaedro soma gema estrella estrella3d esfera",
  "Conos y tubos": "cono tronco cilindro inglete conoSesgado",
};
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const aliases = {
  botella: "vino etiqueta cuello",
  faja: "bote etiqueta envolvente",
  mesa: "nombre boda invitado",
  album: "fotos desplegable acordeon",
  esquinas: "esquinera fotografia",
  porcion: "rebanada pastel tarta cuña",
  estrellaCaja: "estrella starbox",
  cajon: "fósforos",
  oblicuo: "oblicuo",
  marco: "portarretrato paspartú",
  inserto: "acomodadora",
  gema: "piedra preciosa",
  explosiva: "explota explosiva sorpresa",
  almohada: "empaque caja almohada",
  inglete: "cilindro inclinado",
  asa: "gable regalo",
  poligonalTapa: "poligonal",
  etiqueta: "tag",
  redonda: "sombreros",
  cubo: "dado",
};
const colors = [
  "#ec8743",
  "#5575dc",
  "#e66b79",
  "#309780",
  "#9970d2",
  "#cb8619",
];
function thumb(key, i) {
  const g = make(key, models[key][1]);
  const color = colors[i % colors.length];
  const line = g.cut
    .map(
      (e) =>
        "M" +
        e
          .flat()
          .map((n) => +n.toFixed(2))
          .join(" "),
    )
    .join("");
  return `<svg aria-hidden="true" viewBox="${g.x - 4} ${g.y - 4} ${g.width + 8} ${g.height + 8}">${g.faces
    .map(
      (f) =>
        '<polygon fill="' +
        color +
        '" opacity=".35" points="' +
        f
          .flat()
          .map((n) => +n.toFixed(2))
          .join(" ") +
        '"/>',
    )
    .join(
      "",
    )}<path fill="none" stroke="${color}" stroke-width="${Math.max(g.width, g.height) * 0.024}" stroke-linecap="round" d="${line}"/></svg>`;
}
const $ = (s) => document.querySelector(s),
  q = new URLSearchParams(location.search);
let k, values, g, page, requestedPart, drawing;
const scale = () => ({ mm: 1, cm: 10, in: 25.4 })[$("#unit").value];
const focus = [
  "explosiva",
  "almohada",
  "inserto",
  "sobre",
  "elipse",
  "huevo",
  "botella",
  "faja",
  "mesa",
  "album",
  "bolsillo",
  "esquinas",
];
const original = Object.keys(models);
const keys = [...focus, ...original.filter((k) => !focus.includes(k))];
keys.forEach((key, i) => {
  let el = document.createElement("button");
  el.innerHTML =
    (original.indexOf(key) < 12 ? art(original.indexOf(key)) : thumb(key, i)) +
    "<div>" +
    models[key][0] +
    "</div>";
  el.dataset.key = key;
  el.dataset.name = normalize(models[key][0] + " " + (aliases[key] || ""));
  el.onclick = () => {
    choose(key);
    if (
      window.innerWidth <= 760 ||
      $("section").getBoundingClientRect().top > window.innerHeight * 0.6
    )
      $("section").scrollIntoView({ block: "start" });
  };
  $("#gallery").append(el);
});
for (const category of Object.keys(categories))
  $("#category").add(new Option(category, category));
let expanded = false;
function filter() {
  const term = normalize($("#search").value.trim()),
    category = $("#category").value;
  let count = 0;
  const searching = !!(term || category);
  for (const el of $("#gallery").children) {
    const match =
      el.dataset.name.includes(term) &&
      (!category || categories[category].split(" ").includes(el.dataset.key));
    el.hidden = !match || (!expanded && !searching && count >= 12);
    if (match) count++;
  }
  $("#gallery").scrollTop = 0;
  $("#gallery").classList.toggle("initial", !expanded && !searching);
  $("#count").textContent = count ? count + " modelos" : "Sin resultados";
  $("#expand").textContent =
    expanded || searching ? "Ver destacados ↑" : "Ver todas ↓";
  $("#expand").setAttribute("aria-expanded", expanded || searching);
}
$("#search").oninput = $("#category").onchange = filter;
$("#expand").onclick = () => {
  expanded = !expanded && !$("#search").value && !$("#category").value;
  $("#search").value = $("#category").value = "";
  filter();
};
filter();
function choose(key, params) {
  k = key;
  const [title, defaults, guide] = models[k];
  values = defaults.map((v, i) =>
    params?.has("m" + i) ? Number(params.get("m" + i)) : v,
  );
  $("#title").textContent = title;
  $("#guide").textContent = guide;
  Array.from($("#gallery").children).forEach((el, i) =>
    el.setAttribute("aria-pressed", keys[i] === k),
  );
  $("#part").replaceChildren();
  requestedPart = params?.get("pieza") || "";
  fields();
}
function fields() {
  $("#fields").replaceChildren();
  labels(k).forEach((name, i) => {
    const el = document.createElement("label"),
      input = document.createElement("input"),
      [, , points, mm] = dimension(name),
      factor = mm ? scale() : 1;
    input.type = "number";
    input.required = true;
    const [min, max] = dimension(name);
    input.min = +(min / factor).toFixed(6);
    input.max = +(max / factor).toFixed(6);
    input.setAttribute("aria-describedby", "notice");
    input.step = points ? "1" : "any";
    input.value = Number.isFinite(values[i])
      ? +(values[i] / factor).toFixed(6)
      : "";
    input.oninput = () => {
      values[i] =
        input.value === ""
          ? NaN
          : input.valueAsNumber === Number(input.min)
            ? min
            : input.valueAsNumber === Number(input.max)
              ? max
              : +(input.value * factor).toFixed(6);
      render();
    };
    el.append(name, input);
    $("#fields").append(el);
  });
  render();
}
let studio,
  active = q.get("vista") === "3d",
  revision = 0;
for (const [id, key] of [
  ["stock", "grosor"],
  ["tolerance", "reserva"],
]) {
  const input = $("#" + id);
  if (q.has(key)) input.value = q.get(key);
  if (!input.validity.valid) input.value = input.defaultValue;
  input.oninput = render;
}
const artwork = paperEditor(() => {
  active = false;
  render();
});
$("#flat").onclick = () => {
  active = false;
  render();
};
$("#solid").onclick = () => {
  active = true;
  render();
};
async function showStudio() {
  const token = ++revision;
  $("#flat").setAttribute("aria-pressed", !active);
  $("#solid").setAttribute("aria-pressed", active);
  $("#view").hidden = $(".legend").hidden = active;
  $("#studio").hidden = !active;
  studio?.stop();
  if (!active) return;
  try {
    const lib = await import("./folding/studio.js");
    if (token !== revision) return;
    studio ??= lib.studio();
    studio.update(
      k,
      values,
      g,
      drawing === g ? -1 : Number($("#part").value),
      artwork.texture(),
    );
  } catch (err) {
    console.error(err);
    $("#fit").textContent =
      "Error al cargar la vista 3D. Recarga la página o usa el plano 2D.";
  }
}
function render() {
  let error = "";
  try {
    g = make(k, values);
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    g = null;
    error = e.message;
  }
  const valid = !!g;
  const parts = g?.parts || [];
  const select = $("#part");
  $("#pieces").hidden = parts.length < 2;
  if (parts.length > 1 && select.options.length !== parts.length + 1) {
    select.replaceChildren(new Option("Conjunto", ""));
    parts.forEach((_, i) =>
      select.add(new Option("Pieza " + (i + 1), String(i))),
    );
  }
  if (requestedPart && parts.length > 1) {
    if (
      /^[1-9]\d*$/.test(requestedPart) &&
      Number(requestedPart) <= parts.length
    )
      select.value = String(Number(requestedPart) - 1);
    requestedPart = "";
  }
  $("#reverse").hidden = !g?.reverse?.length;
  preview();
  artwork.mount(k, g, drawing, active);
  showStudio();
  page = drawing && sheet(drawing, $("#paper").value);
  $("#notice").textContent = !g
    ? error
    : !page
      ? $("#paper").value === "Mosaico A4"
        ? "El mosaico supera 120 hojas. Reduce las medidas o elige papel Libre."
        : "No cabe a escala real. Prueba Mosaico A4 o papel Libre."
      : page.tiles
        ? page.tiles.length +
          " hojas. Recorta por el marco gris y une las hojas por fila y columna al 100 %."
        : (Array.isArray(page[0]) ? page.length + " hojas. " : "") +
          "Imprime al 100 %, sin ajustar a página.";
  $("#notice").classList.toggle("warn", !page);
  $("#pdf").disabled = !page;
  for (let id of ["svg", "dxf", "share"]) $("#" + id).disabled = !g;
  if (valid) {
    let p = new URLSearchParams({
      modelo: k,
      papel: $("#paper").value,
      unidad: $("#unit").value,
    });
    if (drawing !== g) p.set("pieza", String(Number(select.value) + 1));
    values.forEach((v, i) => p.set("m" + i, v));
    if (active) {
      p.set("vista", "3d");
      p.set("grosor", $("#stock").value);
      p.set("reserva", $("#tolerance").value);
    }
    history.replaceState(null, "", "?" + p);
  }
}
function preview() {
  const selected = $("#part").value;
  drawing = (selected !== "" && g?.parts?.[selected]) || g;
  $("#scope").textContent =
    drawing === g
      ? "Se descarga el conjunto completo."
      : "Se descarga solo la pieza " + (Number(selected) + 1) + ".";
  $("#view").innerHTML = drawing ? svg(drawing, true) : "";
  $("output").textContent = drawing
    ? [drawing.width, drawing.height].map((n) => +n.toFixed(2)).join(" × ") +
      " mm"
    : "";
}
$("#part").onchange = render;
$("#reset").onclick = () => choose(k);
$("#unit").onchange = fields;
$("#paper").onchange = render;
$("#share").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $("#share").textContent = "Enlace copiado";
    setTimeout(() => ($("#share").textContent = "Compartir"), 1800);
  } catch {
    prompt("Copia este enlace", location.href);
  }
};
for (const id of ["pdf", "svg", "dxf"])
  $("#" + id).onclick = async () => {
    const a = document.createElement("a");
    a.download =
      "pliega-" +
      k +
      (drawing === g ? "" : "-pieza-" + (Number($("#part").value) + 1)) +
      "-CC0." +
      id;
    const data =
      id === "pdf"
        ? await pdf(drawing, page)
        : id === "svg"
          ? svg(drawing)
          : dxf(drawing);
    a.href = URL.createObjectURL(
      new Blob([data], {
        type: {
          pdf: "application/pdf",
          svg: "image/svg+xml",
          dxf: "application/dxf",
        }[id],
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
for (const [id, param] of [
  ["unit", "unidad"],
  ["paper", "papel"],
]) {
  let el = $("#" + id);
  if ([...el.options].some((o) => o.value === q.get(param)))
    el.value = q.get(param);
}
choose(keys.includes(q.get("modelo")) ? q.get("modelo") : keys[0], q);
createIcons({ icons: { Scan, RotateCcw, Download, Link2, CodeXml } });
$("#expand").disabled = false;
