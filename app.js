import { errors, templates, fields as englishFields } from "./english.js";
import spanish from "./spanish.json";
import { es, display, millimeters, tr } from "./locale.js";
import { paperEditor } from "./paper.js";
import { art } from "./art.js";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import { createIcons, Scan, RotateCcw, Download, Link2, CodeXml } from "lucide";
import { models, labels, make } from "./geometry.js";
import { svg, dxf, pdf, sheet } from "./files.js";
import { dimension } from "./catalog.js";
if (es) {
  document.querySelector("#zip").href =
    "https://github.com/dovaldev/templatemaker/releases/download/v3.2.0/Pliega-CC0.zip";
  document.documentElement.lang = "es";
  const walk = document.createTreeWalker(
    document.documentElement,
    NodeFilter.SHOW_TEXT,
  );
  while (walk.nextNode()) {
    const n = walk.currentNode,
      key = n.data.trim().replace(/\s+/g, " ");
    if (Object.hasOwn(spanish, key))
      n.data = n.data.replace(n.data.trim(), spanish[key]);
  }
  for (const n of document.querySelectorAll(
    "[aria-label],[title],[placeholder]",
  ))
    for (const name of ["aria-label", "title", "placeholder"]) {
      const key = n.getAttribute(name);
      if (Object.hasOwn(spanish, key)) n.setAttribute(name, spanish[key]);
    }
  document
    .querySelectorAll('a[href="/credits.html"]')
    .forEach((a) => (a.href = "/creditos.html"));
  const link = document.querySelector("#language");
  link.textContent = "EN";
  link.lang = "en-US";
  link.setAttribute("aria-label", "English");
}
const categories = {
  "Papelería y eventos": "botella faja mesa album bolsillo esquinas diario vitrina",
  "Cajas y envases":
    "caja tapa tarjetas curva cajon baja almohada paneles trapecio funda libro",
  "Regalos y fiesta":
    "corazon ataud porcion huevo estrellaCaja explosiva leche asa cesta etiqueta farol casita castillo",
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
const unit = () => $("#unit").value;
for (const opt of $("#unit").options) {
  const code = opt.value;
  opt.value = code;
  const name = {
    in: tr("Pulgadas", "Inches"),
    mm: tr("Milímetros", "Millimeters"),
    cm: tr("Centímetros", "Centimeters"),
  }[code];
  opt.textContent = name + " (" + code + ")";
}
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
    tr(models[key][0], templates[key][0]) +
    "</div>";
  el.dataset.key = key;
  el.dataset.name = normalize(
    templates[key][0] + " " + models[key][0] + " " + (aliases[key] || ""),
  );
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
const categoryNames = [
  "Stationery & events",
  "Boxes & packaging",
  "Gifts & celebrations",
  "Envelopes & bags",
  "Organizers",
  "Geometric boxes",
  "Solids & decorations",
  "Cones & tubes",
];
Object.keys(categories).forEach((category, i) =>
  $("#category").add(new Option(tr(category, categoryNames[i]), category)),
);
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
  $("#count").textContent = count
    ? count + tr(" modelos", " templates")
    : tr("Sin resultados", "No results");
  $("#expand").textContent =
    expanded || searching
      ? tr("Ver destacados ↑", "Show favorites ↑")
      : tr("Ver todas ↓", "Show all ↓");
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
  $("#title").textContent = tr(title, templates[k][0]);
  $("#guide").textContent = tr(guide, templates[k][1]);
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
      u = mm ? unit() : "mm";
    input.type = "number";
    input.required = true;
    const [min, max] = dimension(name);
    input.min = display(min, u);
    input.max = display(max, u);
    input.setAttribute("aria-describedby", "notice");
    input.step = points ? "1" : "any";
    input.value = Number.isFinite(values[i]) ? display(values[i], u) : "";
    input.oninput = () => {
      values[i] =
        input.value === ""
          ? NaN
          : input.valueAsNumber === Number(input.min)
            ? min
            : input.valueAsNumber === Number(input.max)
              ? max
              : millimeters(input.valueAsNumber, u);
      if (mm) input.title = Number.isFinite(values[i]) ? values[i] + " mm" : "";
      render();
    };
    if (mm && Number.isFinite(values[i])) input.title = values[i] + " mm";
    el.append(tr(name, englishFields[name]), input);
    $("#fields").append(el);
  });
  render();
}
let studio,
  active = q.get("vista") === "3d",
  revision = 0;
// Keep the physical dimensions independent of rounded display values.
const material = {};
function showMaterial() {
  for (const [id, key, min, initial] of [
    ["stock", "grosor", 0.01, 0.3],
    ["tolerance", "reserva", 0, 0.1],
  ]) {
    const input = $("#" + id);
    if (!(id in material)) {
      const n = q.has(key) ? Number(q.get(key)) : initial;
      material[id] = Number.isFinite(n) && n >= min && n <= 5 ? n : initial;
    }
    input.min = display(min, unit());
    input.max = display(5, unit());
    input.value = Number.isFinite(material[id])
      ? display(material[id], unit())
      : "";
    input.oninput = () => {
      const n = input.valueAsNumber;
      material[id] =
        n === Number(input.min)
          ? min
          : n === Number(input.max)
            ? 5
            : millimeters(n, unit());
      render();
    };
  }
  document
    .querySelectorAll(".stockUnit")
    .forEach((n) => (n.textContent = "(" + unit() + ")"));
}
const artwork = paperEditor(
  () => {
    active = false;
    render();
  },
  () => {
    if (g) saveLink($("#part"));
  },
);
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
      material,
      unit(),
    );
  } catch (err) {
    console.error(err);
    $("#fit").textContent = tr(
      "Error al cargar la vista 3D. Recarga la página o usa el plano 2D.",
      "Could not load the 3D preview. Reload or use the 2D layout.",
    );
  }
}
function englishError(message, key, values) {
  for (const [i, name] of labels(key).entries()) {
    const [lo, hi, count, mm] = dimension(name),
      v = values[i],
      u = mm ? unit() : "mm";
    if (
      !Number.isFinite(v) ||
      v < lo ||
      v > hi ||
      (count && !Number.isInteger(v))
    )
      return (
        englishFields[name] +
        " must be " +
        (count ? "a whole number " : "") +
        "between " +
        display(lo, u) +
        " and " +
        display(hi, u) +
        (mm ? " " + u : "") +
        "."
      );
  }
  return (
    errors[message] ||
    "These dimensions do not fit together. Adjust the measurements."
  );
}
function render() {
  let error = "";
  try {
    g = make(k, values);
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    g = null;
    error = es ? e.message : englishError(e.message, k, values);
  }
  const valid = !!g;
  const parts = g?.parts || [];
  const select = $("#part");
  $("#pieces").hidden = parts.length < 2;
  if (parts.length > 1 && select.options.length !== parts.length + 1) {
    select.replaceChildren(new Option(tr("Conjunto", "All pieces"), ""));
    parts.forEach((_, i) =>
      select.add(new Option(tr("Pieza ", "Piece ") + (i + 1), String(i))),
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
        ? tr(
            "El mosaico supera 120 hojas. Reduce las medidas o elige papel Libre.",
            "More than 120 sheets. Reduce the size or choose Custom size.",
          )
        : tr(
            "No cabe a escala real. Prueba Mosaico A4 o papel Libre.",
            "Doesn’t fit at actual size. Try Tiled A4 or Custom size.",
          )
      : page.tiles
        ? page.tiles.length +
          tr(
            " hojas. Recorta por el marco gris y une las hojas por fila y columna al 100 %.",
            " sheets. Print at 100%, trim along the gray frame, and join the rows and columns.",
          )
        : (Array.isArray(page[0])
            ? page.length + tr(" hojas. ", " sheets. ")
            : "") +
          tr(
            "Imprime al 100 %, sin ajustar a página.",
            "Print at 100% (actual size). Turn off Fit to page.",
          );
  $("#notice").classList.toggle("warn", !page);
  $("#pdf").disabled = !page;
  for (let id of ["svg", "dxf", "share"]) $("#" + id).disabled = !g;
  if (valid) saveLink(select);
}
function saveLink(select) {
  let p = new URLSearchParams({
    modelo: k,
    papel: $("#paper").value,
    unidad: $("#unit").value,
  });
  if (es) p.set("lang", "es");
  if (artwork.isSample()) artwork.write(p);
  if (drawing !== g) p.set("pieza", String(Number(select.value) + 1));
  values.forEach((v, i) => p.set("m" + i, v));
  if (active) p.set("vista", "3d");
  if (Number.isFinite(material.stock)) p.set("grosor", material.stock);
  if (Number.isFinite(material.tolerance)) p.set("reserva", material.tolerance);
  const other = new URLSearchParams(p);
  if (es) other.delete("lang");
  else other.set("lang", "es");
  $("#language").href = "?" + other;
  history.replaceState(null, "", "?" + p);
}
function preview() {
  const selected = $("#part").value;
  drawing = (selected !== "" && g?.parts?.[selected]) || g;
  $("#scope").textContent =
    drawing === g
      ? tr(
          "Se descarga el conjunto completo.",
          "The download includes all pieces.",
        )
      : tr("Se descarga solo la pieza ", "Only this piece will download — ") +
        (Number(selected) + 1) +
        ".";
  $("#view").innerHTML = drawing ? svg(drawing, true) : "";
  $("output").textContent = drawing
    ? [drawing.width, drawing.height]
        .map((n) => +display(n, unit()).toFixed(5))
        .join(" × ") +
      " " +
      unit()
    : "";
}
$("#part").onchange = render;
$("#reset").onclick = () => choose(k);
$("#unit").onchange = () => {
  showMaterial();
  fields();
};
$("#paper").onchange = render;
$("#share").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $("#share").textContent = tr("Enlace copiado", "Link copied");
    setTimeout(
      () => ($("#share").textContent = tr("Compartir", "Share")),
      1800,
    );
  } catch {
    prompt(tr("Copia este enlace", "Copy this link"), location.href);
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
if (!es) {
  $("#unit").value = "in";
  $("#paper").value = "Carta";
}
for (const [id, param] of [
  ["unit", "unidad"],
  ["paper", "papel"],
]) {
  let el = $("#" + id);
  if ([...el.options].some((o) => o.value === q.get(param)))
    el.value = q.get(param);
}
showMaterial();
if (q.get("sample") === "meadow") artwork.sample(q);
choose(keys.includes(q.get("modelo")) ? q.get("modelo") : keys[0], q);
createIcons({ icons: { Scan, RotateCcw, Download, Link2, CodeXml } });
$("#expand").disabled = false;
let creditTimeout;
$("#copyCredit").onclick = async () => {
  const credit = $("#creditLine").textContent.trim().replace(/\s+/g, " ");
  try {
    await navigator.clipboard.writeText(credit);
    $("#copyCredit").textContent = tr("Crédito copiado", "Credit copied");
    clearTimeout(creditTimeout);
    creditTimeout = setTimeout(
      () =>
        ($("#copyCredit").textContent = tr("Copiar crédito", "Copy credit")),
      1800,
    );
  } catch {
    prompt(tr("Copia este crédito", "Copy this credit"), credit);
  }
};
