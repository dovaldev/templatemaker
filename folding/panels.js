import { tr } from "../locale.js";

// Curved surfaces are built from many small triangles. Treat each continuous
// material region as one panel instead of exposing the mesh to the user.
export function panels(flat) {
  const keys = new Map(),
    serial = new Map();
  return flat.map(({ part, points, outline, style }, i) => {
    const id = part + ":" + (outline ? "p" + i : "s" + style);
    if (!keys.has(id)) {
      serial.set(part, (serial.get(part) || 0) + 1);
      keys.set(id, { group: keys.size + 1, part, number: serial.get(part) });
    }
    let area = 0;
    for (let j = 0; j < points.length; j++) {
      const p = points[j],
        q = points[(j + 1) % points.length];
      area += p.x * q.y - q.x * p.y;
    }
    return { ...keys.get(id), sign: area < 0 ? -1 : 1 };
  });
}
export function mixer(canvas, host, change) {
  const target = document.createElement("select"),
    side = document.createElement("select");
  target.id = "panelTarget";
  side.id = "panelSide";
  target.setAttribute("aria-label", tr("Panel del modelo", "Model panel"));
  side.setAttribute("aria-label", tr("Lado del papel", "Paper side"));
  side.add(new Option(tr("Ambos lados", "Both sides"), 0));
  side.add(new Option(tr("Anverso", "Front of sheet"), 1));
  side.add(new Option(tr("Reverso", "Back of sheet"), -1));
  host.append(target, side);
  const saved = new Map();
  let faces = [],
    groups = [],
    assignments = new Map(),
    history = [],
    key,
    down;
  const active = () => +target.value,
    which = () => +side.value;
  function refresh() {
    change();
  }
  target.onchange = side.onchange = refresh;
  canvas.addEventListener("pointerdown", (e) => {
    down =
      e.isPrimary && target.getClientRects().length
        ? [e.clientX, e.clientY]
        : null;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5)
      down = null;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (
      !down ||
      !e.isPrimary ||
      Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5
    )
      return;
    down = null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) * canvas.width) / rect.width),
      y = Math.floor(((e.clientY - rect.top) * canvas.height) / rect.height);
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
    const hit = api.hits?.[y * canvas.width + x] || 0;
    target.value = String(Math.abs(hit));
    if (hit && which()) side.value = String(Math.sign(hit));
    refresh();
  });
  const api = {
    setup(flat, id, initial) {
      faces = panels(flat);
      groups = [...new Map(faces.map((f) => [f.group, f])).values()];
      if (key === id && target.options.length === groups.length + 1) return;
      if (key) saved.set(key, { assignments, history });
      const previous = saved.get(id);
      key = id;
      history = previous?.history || [];
      assignments =
        previous?.assignments ||
        new Map(initial === undefined ? [] : [[0, initial]]);
      target.replaceChildren(
        new Option(tr("Todo el modelo", "Whole model"), 0),
      );
      side.value = "0";
      const multi = new Set(groups.map((g) => g.part)).size > 1;
      for (const f of groups)
        target.add(
          new Option(
            (multi ? tr("Pieza ", "Part ") + (f.part + 1) + " · " : "") +
              tr("Panel ", "Panel ") +
              f.number,
            f.group,
          ),
        );
    },
    faces: () => faces,
    active,
    which,
    common() {
      const ids = new Set();
      for (const { group } of groups)
        if (!active() || active() === group)
          for (const s of which() ? [which()] : [1, -1])
            ids.add(api.value(group, s));
      return ids.size === 1 ? [...ids][0] : -1;
    },
    value(group = active(), s = which() || 1) {
      return assignments.get(group * s) ?? assignments.get(0);
    },
    apply(value) {
      api.snapshot();
      if (!active() && !which()) {
        assignments.clear();
        assignments.set(0, value);
      } else
        for (const { group } of groups)
          if (!active() || active() === group)
            for (const s of which() ? [which()] : [1, -1])
              assignments.set(s * group, value);
      refresh();
    },
    snapshot() {
      history.push(new Map(assignments));
      if (history.length > 15) history.shift();
    },
    shuffle(count) {
      if (!count) return;
      api.snapshot();
      const last = api.value(1, 1);
      const seed =
        last === undefined
          ? Math.floor(Math.random() * count)
          : (last + 1 + Math.floor(Math.random() * (count - 1))) % count;
      assignments.clear();
      for (const { group } of groups)
        for (const s of [1, -1])
          assignments.set(
            group * s,
            (seed + group - 1 + (s === -1 ? 1 : 0)) % count,
          );
      target.value = "0";
      side.value = "0";
      refresh();
    },
    undo() {
      if (history.length) {
        assignments = history.pop();
        refresh();
      }
    },
    canUndo: () => history.length > 0,
    clear() {
      saved.clear();
      history = [];
      assignments.clear();
      target.value = "0";
      side.value = "0";
      refresh();
    },
    bind(get) {
      api.get = get;
      return api;
    },
  };
  return api;
}
