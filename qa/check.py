"""Independent check of sampled developments with Shapely 2.x."""
import json
import sys
from collections import Counter
from shapely import STRtree
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union


def check(g):
    faces = [Polygon(p) for p in g["faces"]]
    if not all(p.is_valid and p.area > 1e-8 for p in faces):
        raise ValueError("Invalid face")
    # Check actual pairs. Dissolving a whole net can drop a thin panel
    # when a tab root lies on a long sloping edge at floating precision.
    row, col = STRtree(faces).query(faces)
    overlap = 0.0
    for a, b in zip(row, col):
        if a < b:
            overlap += faces[a].intersection(faces[b]).area
            if overlap > 1e-5:
                raise ValueError(f"Overlapping panels {a}, {b}")

    def segments(group):
        return [LineString([(round(x, 6), round(y, 6)) for x, y in edge])
                for edge in g[group]]

    cuts = segments("cut")
    lines = cuts + segments("fold")
    if sum(line.length for line in lines) - unary_union(lines).length > 1e-4:
        raise ValueError("Duplicate segments")
    degree = Counter(p for line in cuts for p in line.coords)
    if any(n % 2 for n in degree.values()):
        raise ValueError("Open contour")
    # Fold-to-fold crossings are intentional in gussets and origami.
    if len(STRtree(lines).query(cuts, predicate="crosses")[0]):
        raise ValueError("Crossing cut")


total = 0
seen = set()
for row in sys.stdin:
    case = json.loads(row)
    try:
        check(case)
    except Exception:
        print(case["k"], case["values"], file=sys.stderr)
        raise
    total += 1
    seen.add(case["k"])
if len(seen) != 79:
    raise ValueError("Incomplete catalogue")
print(total, "validated cases across", len(seen), "models")
