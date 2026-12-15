import { layout } from "./drawing.js";
import { forStock } from "./material.js";
import { model3d } from "./folding/engine.js";
import { inspect } from "./folding/fit.js";
import { errors, templates, fields as englishFields } from "./english.js";
import spanish from "./spanish.json";
import { es, display, millimeters, tr } from "./locale.js";
import { paperEditor } from "./paper.js";
import "@fontsource-variable/fraunces/wght.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import { createIcons, Scan, RotateCcw, Download, Link2, CodeXml } from "lucide";
import { models, labels, make } from "./geometry.js";
import { svg, dxf, pdf, sheet } from "./files.js";
import { dimension } from "./catalog.js";
if (es) {
  document.querySelector("#zip").href =
    "https://github.com/dovaldev/templatemaker/releases/download/v3.7.1/Pliega-CC0.zip";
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
  "Papelería y eventos":
    "botella faja mesa album bolsillo esquinas diario vitrina popup cuaderno",
  "Cajas y envases":
    "caja tapa tarjetas curva cajon baja almohada paneles trapecio funda libro maleta caramelo",
  "Regalos y fiesta":
    "corazon ataud porcion huevo estrellaCaja explosiva leche asa cesta etiqueta farol casita castillo fortaleza carrusel mariposa petalos multicapa",
  "Sobres y bolsas": "sobre correo bolsa mochila bolso",
  Organización: "bandeja separador marco inserto encajable expositor adviento",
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
const previews = import.meta.glob("./previews/*.webp", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});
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
  "casita",
  "album",
  "corazon",
  "libro",
  "bolsa",
  "estrella3d",
];
const original = Object.keys(models);
const keys = [...focus, ...original.filter((k) => !focus.includes(k))];
const linked = keys.indexOf(q.get("modelo"));
if (linked >= 6) keys.unshift(...keys.splice(linked, 1));
keys.forEach((key, i) => {
  let el = document.createElement("button");
  el.innerHTML =
    `<img width="120" height="88" alt="" src="${previews["./previews/" + key + ".webp"]}" ${i >= 12 ? 'loading="lazy" fetchpriority="low"' : ""}>` +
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
    const slot = autoFit.checked && name === "Ranura";
    input.readOnly = slot;
    if (slot)
      input.title = tr(
        "Se calcula a partir del grosor y la reserva.",
        "Calculated from thickness and allowance.",
      );
    el.append(
      autoFit.checked && name === "Holgura"
        ? tr("Holgura mínima", "Min. clearance")
        : tr(name, englishFields[name]),
      input,
    );
    $("#fields").append(el);
  });
  render();
}
let studio,
  active = q.get("vista") === "3d",
  revision = 0;
// Keep the physical dimensions independent of rounded display values.
const material = {};
const autoFit = $("#autoFit");
autoFit.checked = q.get("ajuste") !== "manual";
autoFit.onchange = fields;
const mixed = $("#mixed");
let mixedChoice = q.has("mixto") ? q.get("mixto") === "1" : undefined;
mixed.onchange = () => {
  mixedChoice = mixed.checked;
  render();
};
function describeFit(g) {
  const info = $("#adjusted");
  info.classList.remove("warn");
  if (!autoFit.checked) {
    info.textContent = tr(
      "Modo manual. El grosor solo afecta a la vista 3D.",
      "Manual mode. Thickness only affects the 3D preview.",
    );
    return;
  }
  if (!g) {
    info.textContent = "";
    return;
  }
  const { flat, values: cut, gap } = g.adjustment;
  if (flat) {
    info.textContent = tr(
      "Este diseño no necesita compensación.",
      "This design needs no stock adjustment.",
    );
    return;
  }
  const mm = (x) => display(x, unit()) + " " + unit();
  const names = labels(k);
  const box = [
    "caja",
    "tapa",
    "cajon",
    "bandeja",
    "libro",
    "baja",
    "tarjetas",
    "paneles",
    "maleta",
    "mochila",
    "cubo",
    "castillo",
    "vitrina",
  ].includes(k);
  const changes = cut.flatMap((x, i) =>
    x === values[i] || ["Holgura", "Ranura"].includes(names[i])
      ? []
      : [tr(names[i], englishFields[names[i]]) + " " + mm(x)],
  );
  const lines = [];
  if (box)
    lines.push(
      tr("Introduce medidas interiores.", "Enter inside dimensions above."),
    );
  if (box && changes.length === 3)
    lines.push(
      tr("Pliegues · ", "Fold spacing · ") +
        cut
          .slice(0, 3)
          .map((x) => display(x, unit()))
          .join(" × ") +
        " " +
        unit(),
    );
  else if (changes.length)
    lines.push(
      tr("Medidas de trazado · ", "Layout dimensions · ") + changes.join(" · "),
    );
  else if (g.sheets) {
    const offset = mm((material.stock + g.adjustment.innerStock) / 2);
    lines.push(
      tr(
        `En esquinas exteriores, pega el pliegue a ${offset} del borde hacia dentro. En las entrantes, deja que sobresalga ${offset}.`,
        `At outside corners, position the crease ${offset} inside the edge. At inside corners, extend it ${offset} past the edge.`,
      ),
    );
  } else
    lines.push(
      tr("Pestañas ajustadas al grosor.", "Tabs adjusted for thickness."),
    );
  if (g.adjustment.innerStock) {
    const outer = mm(material.stock),
      inner = mm(g.adjustment.innerStock);
    lines.unshift(
      k === "soma"
        ? tr(
            `Caras de ${outer}. Corta las tiras aparte en papel de ${inner}. El PDF separa los materiales.`,
            `Use ${outer} faces. Cut separate strips from ${inner} paper. The PDF separates both materials.`,
          )
        : tr(
            `Cubierta de ${outer} (1). Usa ${inner} para hojas, bolsillos, solapas y faja (2–6).`,
            `Cover (1) on ${outer} board. Use ${inner} for pages, pockets, tabs and band (2–6).`,
          ),
    );
  }
  if (gap != null)
    lines.push(tr("Holgura mínima · ", "Minimum gap · ") + mm(gap));
  if (k === "separador") lines.push(tr("Ranura · ", "Slot · ") + mm(cut[5]));
  const report = inspect(
    model3d(k, cut, g),
    material.stock,
    material.tolerance,
    unit(),
  );
  if (report.limit < 1 || report.warning) {
    info.classList.add("warn");
    lines.push(
      tr(
        "Revisa el encaje en 3D antes de cortar.",
        "Check the 3D fit before cutting.",
      ),
    );
  }
  info.textContent = lines.join("\n");
  return report;
}
function showMaterial() {
  for (const [id, key, min, initial] of [
    ["stock", "grosor", 0.01, 0.3],
    ["innerStock", "interior", 0.01, 0.3],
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
    const eligible = autoFit.checked && ["soma", "cuaderno"].includes(k);
    $("#mixedControls").hidden = !eligible;
    mixed.checked = eligible && (mixedChoice ?? material.stock === 5);
    $("#insideRow").hidden = !mixed.checked;
    $("#innerStock").disabled = !mixed.checked;
    g = autoFit.checked
      ? forStock(k, values, {
          ...material,
          innerStock: mixed.checked ? material.innerStock : undefined,
        })
      : make(k, values);
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    g = null;
    error =
      mixed.checked &&
      !(material.innerStock >= 0.01 && material.innerStock <= material.stock)
        ? tr(
            "El grosor interior debe estar entre 0,01 mm y el exterior.",
            "Inner thickness must be between 0.01 mm and the outer thickness.",
          )
        : es
          ? e.message
          : englishError(e.message, k, values);
  }
  if (
    autoFit.checked &&
    (!$("#stock").validity.valid || !$("#tolerance").validity.valid)
  ) {
    g = null;
    error = tr(
      "Grosor de 0,01 a 5 mm y reserva de 0 a 5 mm.",
      "Use 0.01–5 mm thickness and 0–5 mm allowance.",
    );
  }
  if (k === "separador" && autoFit.checked)
    $("#fields input[readonly]").value = g
      ? display(g.adjustment.values[5], unit())
      : "";

  $("#vectorChoice").hidden = !g?.sheets;
  if (k === "soma") {
    $("#guide").textContent = g?.sheets
      ? tr(
          "Empareja cada tira con los dos bordes del mismo número en su bloque. Pliega por la línea central azul o en sentido contrario si es naranja. Deja lisas las tiras sin línea. Pega una mitad por dentro, cierra el bloque y pega la otra mitad. Prueba un bloque primero.",
          "Match each strip to the two edges with the same number on its block. Fold on blue lines, reverse orange folds and leave unscored strips flat. Glue one half inside, close the block and glue the other half. Test one block first.",
        )
      : tr(models[k][2], templates[k][1]);
    if (g?.sheets)
      Array.from($("#vectorStock").options).forEach(
        (opt, i) =>
          (opt.textContent = [
            tr("Todo", "All"),
            tr("Caras", "Faces") + " · " + material.stock + " mm",
            tr("Tiras", "Strips") + " · " + material.innerStock + " mm",
          ][i]),
      );
  }
  material.report = describeFit(g);
  const valid = !!g;
  const parts = g?.parts || [];
  const select = $("#part");
  $("#pieces").hidden = parts.length < 2;
  if (parts.length > 1 && select.options.length !== parts.length + 1) {
    select.replaceChildren(new Option(tr("Conjunto", "All pieces"), ""));
    parts.forEach((_, i) =>
      select.add(
        new Option(
          k === "adviento"
            ? (i % 2 ? tr("Funda ", "Sleeve ") : tr("Cajón ", "Drawer ")) +
                (1 + Math.floor(i / 2))
            : tr("Pieza ", "Piece ") + (i + 1),
          String(i),
        ),
      ),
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
  p.set("ajuste", autoFit.checked ? "auto" : "manual");
  if (es) p.set("lang", "es");
  if (artwork.isSample()) artwork.write(p);
  if (drawing !== g) p.set("pieza", String(Number(select.value) + 1));
  values.forEach((v, i) => p.set("m" + i, v));
  if (active) p.set("vista", "3d");
  if (!$("#mixedControls").hidden) {
    if (mixedChoice !== undefined || mixed.checked)
      p.set("mixto", mixed.checked ? "1" : "0");
    if (mixed.checked) p.set("interior", material.innerStock);
  }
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
    const layer =
      id !== "pdf" && drawing.sheets ? $("#vectorStock").value : "all";
    let vector = drawing;
    if (layer !== "all") {
      const stockParts = (drawing.parts ?? [drawing]).map((p) => p[layer]);
      vector =
        stockParts.length === 1
          ? stockParts[0]
          : {
              ...layout(stockParts),
              stockLabel: stockParts[0].stockLabel.split(" - ").at(-1),
            };
    }
    a.download =
      "pliega-" +
      k +
      (drawing === g ? "" : "-pieza-" + (Number($("#part").value) + 1)) +
      (layer === "all" ? "" : "-" + layer) +
      "-CC0." +
      id;
    const data =
      id === "pdf"
        ? await pdf(drawing, page)
        : id === "svg"
          ? svg(vector)
          : dxf(vector);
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
