import { bounds, join, move } from "./drawing.js";
import { edgeFrame } from "./folding/tabs.js";
import { v, panel, basis, X, Y } from "./folding/math.js";
import { Quaternion } from "three";

// The two inside surfaces intersect one half-sum of gauges away from
// each center plane. At a reflex corner both wings must bridge this gap.
export function strips(p, w, stock, innerStock) {
  const gap = (stock + innerStock) / 2;
  const board = { ...p, ...bounds(p.cut.flat()) };
  delete board.glue;
  const paper = { faces: [], cut: [], fold: [], reverse: [], marks: [] };
  const cols = 5,
    step = w * 0.6,
    row = w * 0.55 + 2 * gap + 1;
  p.glue.forEach((tab, i) => {
    const turn = Math.round(Math.sin(tab.angle) * tab.sign);
    const x = (i % cols) * step,
      y = Math.floor(i / cols) * row;
    const width = w * 0.32,
      depth = w * 0.17 + (turn < 0 ? gap : 0),
      bevel = w * 0.105;
    Object.assign(tab, { turn, width, depth, bevel });
    const point = (u, d) => [x + u, y + depth + d];
    const a = point(0, 0),
      b = point(width, 0);
    paper.marks.push({
      label: tab.label,
      at: point(width / 2, turn ? depth * 0.48 : 0),
      size: Math.min(w * 0.104, 2.4),
    });
    for (const sign of tab.reverse ? [-1, 1] : [1, -1]) {
      const c = point(bevel, sign * depth),
        d = point(width - bevel, sign * depth);
      paper.faces.push([a, c, d, b]);
      paper.cut.push([a, c], [c, d], [d, b]);
    }
    if (turn) paper.fold.push([a, b]);
    if (turn < 0) paper.reverse.push([a, b]);
  });
  Object.assign(paper, bounds(paper.cut.flat()));
  const placed = move(paper, board.x, board.y + board.height + 5);
  Object.assign(p, join([board, placed]), { board, paper: placed });
}
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
export function attach(groups, plans, time, stock, inner, fold) {
  const slide = ramp(time, 0.06, 0.18),
    bend = ramp(time, 0.18, 0.26),
    land = ramp(time, 0.26, 0.36);
  for (const { i, p, start } of plans) {
    const group = groups[i];
    if (!group.length) continue;
    p.glue.forEach((tab, index) => {
      const { face, j, ref, turn, angle, width, depth, bevel, sign } = tab;
      const { a, b, axis, rad } = edgeFrame(group[face], j, ref);
      const normal = axis.clone().cross(rad).multiplyScalar(-sign);
      const gap = (stock + inner) / 2;
      const origin = a
        .clone()
        .lerp(b, 0.5)
        .addScaledVector(axis, -width / 2)
        .addScaledVector(rad, turn * gap)
        .addScaledVector(normal, gap);
      let u = axis,
        d = rad;
      if (time < 0.36) {
        const flip = axis.clone().cross(rad).z < 0;
        const from = v(p.paper.faces[index * 2][0]).add(start);
        origin.lerp(from, 1 - slide);
        const lift =
          (2 * gap + width + 2 + index * (inner + 0.5)) *
          ramp(time, 0, 0.06) *
          (1 - land);
        origin.addScaledVector(normal, lift);
        const q = new Quaternion().slerp(
          basis(axis, flip ? rad.clone().negate() : rad),
          slide,
        );
        u = X.clone().applyQuaternion(q);
        d = Y.clone()
          .applyQuaternion(q)
          .multiplyScalar(flip ? -1 : 1);
      }
      // Let the neighboring wing pass before closing these four corner seams.
      for (const [side, dir] of [
        d,
        d
          .clone()
          .negate()
          .applyAxisAngle(
            u,
            angle *
              bend *
              (1 +
                (face === 8 && [2, 3, 5, 6].includes(i) ? -0.8 : 0) *
                  (1 - ramp(fold, 0.93, 1))),
          ),
      ].entries()) {
        const pt = (s, l) =>
          origin.clone().addScaledVector(u, s).addScaledVector(dir, l);
        group.push({
          ...panel(
            [
              pt(0, 0),
              pt(bevel, depth),
              pt(width - bevel, depth),
              pt(width, 0),
            ],
            [],
            2,
          ),
          part: i,
          glue: true,
          tab,
          side,
          gauge: inner,
        });
      }
    });
  }
}
