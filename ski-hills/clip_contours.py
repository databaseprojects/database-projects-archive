"""Clip bird's-eye contour polylines to the sheet, then simplify them.

The frontal sheet is a 1000 by 1000 frame. Contour strokes used to keep
every sample up to 220 units past that frame. The page already hides that
overhang (the fade mask is 0..1000, and clipFrontalSheet clips the group).
Stored lines now stop at the frame plus a few units of margin, so a stroke
still covers the border after anti-aliasing. A segment that crosses the
edge ends on the intersection. A line that leaves and comes back is split,
so the outside bend is not replaced by a chord across the sheet.

The clipped piece is then simplified with Douglas-Peucker. The tolerance
is in the same paper units as the 1000 by 1000 frame. Endpoints stay, so a
line that meets the border still meets it. Runs and lifts are not passed
through here.
"""
from __future__ import annotations

FRAME = 1000.0
# A few units past the frame. Enough for a round cap and anti-aliasing,
# and still inside the region the page clip hides.
CONTOUR_CLIP_MARGIN = 4.0
# Douglas-Peucker tolerance, in paper units. 0.1 is one tenth of a unit
# on the 1000 frame, below a pixel at the sizes the site draws.
CONTOUR_SIMPLIFY_TOL = 0.1

# Samples farther out than this never meet the sheet. The build still
# accepts them into the occlusion pass (see build-frontal.py) so a short
# run near the edge is judged with the points just outside the frame.
# Only the written stroke is clipped to CONTOUR_CLIP_MARGIN.
CONTOUR_FAR_CULL = 220.0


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


def simplify_indices(xs, ys, tol=None):
    """Douglas-Peucker. Returns indices into xs/ys, endpoints included.

    A point is dropped when its distance to the current chord is within
    `tol`. The chord distance is the distance to the closest point on the
    segment, which is the GEOS rule shapely.simplify uses.
    """
    n = len(xs)
    if n <= 2:
        return list(range(n))
    import numpy as np

    tol = CONTOUR_SIMPLIFY_TOL if tol is None else float(tol)
    tol2 = tol * tol
    xa = np.asarray(xs, dtype=np.float64)
    ya = np.asarray(ys, dtype=np.float64)
    keep = np.zeros(n, dtype=bool)
    keep[0] = True
    keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        ax = xa[a]
        ay = ya[a]
        bx = xa[b]
        by = ya[b]
        abx = bx - ax
        aby = by - ay
        ab2 = abx * abx + aby * aby
        px = xa[a + 1 : b]
        py = ya[a + 1 : b]
        apx = px - ax
        apy = py - ay
        if ab2 <= 1e-24:
            d2 = apx * apx + apy * apy
        else:
            t = (apx * abx + apy * aby) / ab2
            np.clip(t, 0.0, 1.0, out=t)
            dx = apx - t * abx
            dy = apy - t * aby
            d2 = dx * dx + dy * dy
        i = int(np.argmax(d2))
        if float(d2[i]) > tol2:
            k = a + 1 + i
            keep[k] = True
            stack.append((a, k))
            stack.append((k, b))
    return [int(i) for i in np.flatnonzero(keep)]


def clip_and_simplify_line(points, tolerance=None, margin=None):
    """Paper-space polylines, one list of (x, y) per drawn piece.

    Clip first, then simplify each piece. A line that only passes outside
    the frame comes back empty. Endpoints of each clipped piece stay.
    """
    pieces = clip_vertices(points, margin)
    tol = CONTOUR_SIMPLIFY_TOL if tolerance is None else float(tolerance)
    out = []
    for piece in pieces:
        idx = simplify_indices([p[0] for p in piece], [p[1] for p in piece], tol)
        simplified = []
        for i in idx:
            x, y = piece[i][0], piece[i][1]
            if simplified and abs(simplified[-1][0] - x) <= 1e-9 and abs(simplified[-1][1] - y) <= 1e-9:
                continue
            simplified.append((x, y))
        if len(simplified) >= 2:
            out.append(simplified)
    return out


def inside_index_ok(points, pieces, margin=None):
    """Every original point inside the clip rect survived the clip, in order.

    This checks the clip only. Simplification is allowed to drop those
    points afterwards.
    """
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


def _dist_to_segment(px, py, ax, ay, bx, by):
    abx = bx - ax
    aby = by - ay
    ab2 = abx * abx + aby * aby
    if ab2 <= 1e-24:
        return ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
    t = ((px - ax) * abx + (py - ay) * aby) / ab2
    if t < 0.0:
        t = 0.0
    elif t > 1.0:
        t = 1.0
    dx = px - (ax + t * abx)
    dy = py - (ay + t * aby)
    return (dx * dx + dy * dy) ** 0.5


def max_deviation(points, simplified):
    """Largest distance from an original point to the simplified polyline."""
    if len(simplified) < 2:
        return 0.0
    worst = 0.0
    j = 0
    for x, y in points:
        # The simplified line is ordered along the original, so the
        # nearest segment is near the last one that passed this point.
        best = None
        for k in range(len(simplified) - 1):
            d = _dist_to_segment(x, y, simplified[k][0], simplified[k][1], simplified[k + 1][0], simplified[k + 1][1])
            if best is None or d < best:
                best = d
        if best is not None and best > worst:
            worst = best
        j += 1
    return worst


def _self_check():
    # Straight run collapses to its ends.
    straight = [(0.0, 500.0), (10.0, 500.04), (20.0, 499.97), (30.0, 500.0)]
    got = clip_and_simplify_line(straight)
    assert len(got) == 1 and len(got[0]) == 2, got
    assert abs(got[0][0][0] - 0.0) < 1e-9 and abs(got[0][-1][0] - 30.0) < 1e-9

    # A bend past the tolerance stays.
    bent = [(0.0, 0.0), (10.0, 5.0), (20.0, 0.0)]
    got = clip_and_simplify_line(bent)
    assert len(got[0]) == 3, got

    # Outside overhang is cut on the margin, and a leave-and-return splits.
    leave = [(500.0, 500.0), (500.0, 1500.0), (800.0, 1500.0), (800.0, 500.0)]
    pieces = clip_vertices(leave)
    assert len(pieces) == 2, pieces
    assert abs(pieces[0][-1][1] - 1004.0) < 1e-6
    assert abs(pieces[1][0][1] - 1004.0) < 1e-6
    assert inside_index_ok(leave, pieces)

    # A point strictly inside is not dropped by the clip.
    inside = [(-50.0, 10.0), (10.0, 10.0), (20.0, 30.0), (1050.0, 40.0)]
    pieces = clip_vertices(inside)
    assert inside_index_ok(inside, pieces)
    simplified = clip_and_simplify_line(inside, tolerance=0.1)
    assert simplified[0][0][0] < -3.9 and simplified[0][-1][0] > 1003.9

    # A wiggle inside the tolerance collapses. One past it stays.
    dense = [(float(i), (0.04 if i % 2 else -0.04)) for i in range(0, 400)]
    got = clip_and_simplify_line(dense, tolerance=0.1)
    assert max_deviation(dense, got[0]) <= 0.1 + 1e-9, max_deviation(dense, got[0])
    assert len(got[0]) < len(dense)
    kept = clip_and_simplify_line([(0.0, 0.0), (5.0, 0.2), (10.0, 0.0)], tolerance=0.1)
    assert len(kept[0]) == 3, kept
    print("clip_contours ok", "dense", len(dense), "->", len(got[0]))


if __name__ == "__main__":
    _self_check()
