import { sub, panel } from "./math.js";

// A hinge uses an indexed edge of a body face. The reference vertex stays
// on that face even when the entire assembly is rotated or pulled apart.
export function edgeFrame(f, j, ref) {
  const a = f.points[j],
    b = f.points[(j + 1) % f.points.length];
  const axis = sub(b, a).normalize();
  const rad = sub(f.points[ref], a);
  rad.addScaledVector(axis, -axis.dot(rad)).normalize();
  return { a, b, axis, rad };
}
export function foldedTabs(faces, parts, t, stock, selected, k) {
  const body = parts.map(() => []),
    out = [];
  for (const f of faces) body[f.part].push(f);
  parts.forEach((p, i) => {
    if (selected >= 0 && i !== selected) return;
    for (const tab of p.glue || []) {
      const { face, j, ref, depth, angle, sign, offset, bevel } = tab;
      const { a, b, axis, rad } = edgeFrame(body[i][face], j, ref);
      const time =
        k === "marco"
          ? Math.min(1, t * 7)
          : k === "carrusel" && i === 6
            ? Math.min(1, t * 6)
            : Math.min(1, t * 3);
      // Pre-bend tabs inward until the receiving face clears their tips.
      const end =
        k === "carrusel" ? 0.8 * 0.72 * 0.72 : k === "soma" ? 0.72 : 1;
      const spring =
        (k === "carrusel" && i === 6) ||
        k === "soma" ||
        k === "piramideN" ||
        k === "icosaedro"
          ? Math.max(
              0,
              Math.min(1, (end - t) / ((k === "carrusel" ? 0.1 : 0.02) * end)),
            )
          : 0;
      const bend =
        (angle +
          spring *
            sign *
            (k === "soma" && i === 1 && face === 16 ? 1.1 : 0.52)) *
        time;
      const direction = rad.negate().applyAxisAngle(axis, bend);
      const delta = axis
        .clone()
        .cross(direction)
        .multiplyScalar(stock * sign * time);
      if (Math.abs(angle) < Math.PI - 1e-5 && Math.cos(bend) < 0)
        delta.addScaledVector(
          direction,
          (-stock * Math.cos(bend)) / Math.max(0.15, Math.abs(Math.sin(bend))),
        );
      const u = a.clone().addScaledVector(axis, offset).add(delta);
      const z = b.clone().addScaledVector(axis, -offset).add(delta);
      out.push({
        ...panel(
          [
            u,
            u
              .clone()
              .addScaledVector(axis, bevel)
              .addScaledVector(direction, depth),
            z
              .clone()
              .addScaledVector(axis, -bevel)
              .addScaledVector(direction, depth),
            z,
          ],
          [],
          2,
        ),
        part: i,
        glue: true,
        tab,
      });
    }
  });
  return out;
}
