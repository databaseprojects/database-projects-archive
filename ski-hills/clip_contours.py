"""Clip bird's-eye contour polylines to the sheet.

The frontal sheet is a 1000 by 1000 frame. Contour strokes used to keep
every sample up to 220 units past that frame. The page already hides that
overhang (the fade mask is 0..1000, and clipFrontalSheet clips the group).
Stored lines now stop at the frame plus a few units of margin, so a stroke
still covers the border after anti-aliasing. A segment that crosses the
edge ends on the intersection. A line that leaves and comes back is split,
so the outside bend is not replaced by a chord across the sheet.
"""
from __future__ import annotations

FRAME = 1000.0
# A few units past the frame. Enough for a round cap and anti-aliasing,
# and still inside the region the page clip hides.
CONTOUR_CLIP_MARGIN = 4.0

# Samples farther out than this never meet the sheet. The build still
# accepts them into the occlusion pass (see build-frontal.py) so a short
# run near the edge is judged with the points just outside the frame.
# Only the written stroke is clipped to CONTOUR_CLIP_MARGIN.
CONTOUR_FAR_CULL = 220.0

# Douglas-Peucker tolerance, in sheet units. Endpoints stay put, so a
# stroke that was clipped to the frame margin still meets that edge.
CONTOUR_SIMPLIFY_TOLERANCE = 0.1


def clip_bounds(margin=None):
    pad = CONTOUR_CLIP_MARGIN if margin is None else float(margin)
    return -pad, -pad, FRAME + pad, FRAME + pad


def off_sheet(px, py, cull=None):
    """True when a sample is too far out to meet the frame."""
    limit = CONTOUR_FAR_CULL if cull is None else float(cull)
    hi = FRAME + limit
    return px < -limit or px > hi or py < -limit or py > hi


def _liang_barsky(x0, y0, x1, y1, xmin, ymin, xmax, ymax):
    """Return (t0, t1) of the segment inside the rect, or None."""
    dx = x1 - x0
    dy = y1 - y0
    t0 = 0.0
    t1 = 1.0
    for p, q in (
        (-dx, x0 - xmin),
        (dx, xmax - x0),
        (-dy, y0 - ymin),
        (dy, ymax - y0),
    ):
        if p == 0.0:
            if q < 0.0:
                return None
            continue
        t = q / p
        if p < 0.0:
            if t > t1:
                return None
            if t > t0:
                t0 = t
        else:
            if t < t0:
                return None
            if t < t1:
                t1 = t
    if t0 > t1:
        return None
    return t0, t1


def clip_vertices(points, margin=None):
    """Clip a polyline to the frame plus margin.

    `points` is a sequence of (x, y). Each returned vertex is
    (x, y, src). `src` is the index of an original point when that
    vertex is kept as-is, and None when it is an intersection on the edge.
    A crossing that leaves the rectangle ends the piece, so a later
    re-entry starts a new piece.
    """
    pts = [(float(p[0]), float(p[1])) for p in points]
    if len(pts) < 2:
        return []
    xmin, ymin, xmax, ymax = clip_bounds(margin)
    eps = 1e-9
    pieces = []
    cur = []

    def push(x, y, src):
        if cur:
            lx, ly, ls = cur[-1]
            # The shared vertex of two segments is pushed twice. Keep it once.
            # A repeated original sample (same place, next index) stays, so the
            # stored point list inside the frame is untouched. A new
            # intersection that lands on the previous vertex is not repeated.
            if src is not None and src == ls:
                return
            if src is None and abs(lx - x) <= eps and abs(ly - y) <= eps:
                return
        cur.append((x, y, src))

    def flush():
        nonlocal cur
        if len(cur) >= 2:
            pieces.append(cur)
        cur = []

    for i in range(len(pts) - 1):
        x0, y0 = pts[i]
        x1, y1 = pts[i + 1]
        hit = _liang_barsky(x0, y0, x1, y1, xmin, ymin, xmax, ymax)
        if hit is None:
            flush()
            continue
        t0, t1 = hit
        if t0 <= eps:
            sx, sy, ss = x0, y0, i
        else:
            sx = x0 + t0 * (x1 - x0)
            sy = y0 + t0 * (y1 - y0)
            ss = None
        if t1 >= 1.0 - eps:
            ex, ey, es = x1, y1, i + 1
        else:
            ex = x0 + t1 * (x1 - x0)
            ey = y0 + t1 * (y1 - y0)
            es = None
        if t0 > eps:
            flush()
        push(sx, sy, ss)
        push(ex, ey, es)
        if t1 < 1.0 - eps:
            flush()
    flush()
    return pieces


def clip_contour_polylines(points, margin=None):
    """Paper-space polylines, one list of (x, y) per drawn piece."""
    return [[(x, y) for x, y, _src in piece] for piece in clip_vertices(points, margin)]


def inside_index_ok(points, pieces, margin=None):
    """Every original point inside the clip rect survived, in order."""
    xmin, ymin, xmax, ymax = clip_bounds(margin)
    # A sample that only sits on the edge, with the line leaving the
    # rectangle on both sides, is a cap the page clip already hides.
    # It does not have to survive as its own vertex. Anything strictly
    # inside does. Kept vertices must still lie on or inside the edge.
    eps = 1e-6
    slack = 1e-4
    want = []
    allowed = set()
    for i, p in enumerate(points):
        x, y = float(p[0]), float(p[1])
        if xmin - slack <= x <= xmax + slack and ymin - slack <= y <= ymax + slack:
            allowed.add(i)
        if xmin + eps < x < xmax - eps and ymin + eps < y < ymax - eps:
            want.append(i)
    got = [src for piece in pieces for _x, _y, src in piece if src is not None]
    # A repeated visit of the same vertex (the shared endpoint of two
    # segments) is one kept point.
    collapsed = []
    for src in got:
        if collapsed and collapsed[-1] == src:
            continue
        collapsed.append(src)
    if any(src not in allowed for src in collapsed):
        return False
    want_set = set(want)
    interior = [src for src in collapsed if src in want_set]
    return interior == want


def _farthest(xs, ys, i, j):
    """Index and squared distance of the vertex farthest from segment i-j."""
    if j <= i + 1:
        return -1, 0.0
    x0 = xs[i]
    y0 = ys[i]
    dx = xs[j] - x0
    dy = ys[j] - y0
    seg_x = xs[i + 1 : j]
    seg_y = ys[i + 1 : j]
    denom = dx * dx + dy * dy
    if denom == 0.0:
        dist2 = (seg_x - x0) ** 2 + (seg_y - y0) ** 2
    else:
        t = ((seg_x - x0) * dx + (seg_y - y0) * dy) / denom
        if t.min() < 0.0 or t.max() > 1.0:
            t = t.clip(0.0, 1.0)
        dist2 = (seg_x - (x0 + t * dx)) ** 2 + (seg_y - (y0 + t * dy)) ** 2
    k = int(dist2.argmax())
    return i + 1 + k, float(dist2[k])


def simplify_indices(xs, ys, tolerance=None):
    """Douglas-Peucker. The first and last index are always kept.

    `xs` and `ys` are sequences of sheet coordinates. A vertex is dropped
    when it lies within `tolerance` of the kept segment.
    """
    import numpy as np

    tol = CONTOUR_SIMPLIFY_TOLERANCE if tolerance is None else float(tolerance)
    xs = np.asarray(xs, dtype=np.float64)
    ys = np.asarray(ys, dtype=np.float64)
    n = int(xs.shape[0])
    if n <= 2:
        return list(range(n))
    tol2 = tol * tol
    keep = np.zeros(n, dtype=bool)
    keep[0] = True
    keep[n - 1] = True
    stack = [(0, n - 1)]
    while stack:
        i, j = stack.pop()
        idx, dist2 = _farthest(xs, ys, i, j)
        if idx < 0 or dist2 <= tol2:
            continue
        keep[idx] = True
        stack.append((i, idx))
        stack.append((idx, j))
    return [i for i in range(n) if keep[i]]


def simplify_polyline(points, tolerance=None):
    """Sheet-unit polyline. Endpoints are unchanged."""
    if len(points) < 3:
        return list(points)
    xs = [float(p[0]) for p in points]
    ys = [float(p[1]) for p in points]
    idx = simplify_indices(xs, ys, tolerance)
    if len(idx) == len(points):
        return list(points)
    return [points[i] for i in idx]
