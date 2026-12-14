#!/usr/bin/env python3
"""Clip stored bird's-eye contour geometry to the frame.

DEM rasters for a full rebuild are not in this checkout, so this rewrites
the contour polylines and paths already in ski-hills/frontal/*.svg. It uses
the same rectangle and intersection as build-frontal.py (clip_contours.py).
Tree layers, washes, runs, lifts, masks, colours and every other element
are copied through unchanged. Wash files are left alone.

    python3 ski-hills/clip-frontal-svgs.py
    python3 ski-hills/clip-frontal-svgs.py --dry-run
"""
from __future__ import annotations

import argparse
import gzip
import json
import os
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from clip_contours import clip_vertices, inside_index_ok, simplify_indices

FRONTAL = ROOT / "frontal"
TAG_RE = re.compile(
    r"<(polyline|path)\b[^>]*\bsh-frontal-contour\b[^>]*>",
)
POINTS_RE = re.compile(r'\bpoints="([^"]*)"')
D_RE = re.compile(r'\bd="([^"]*)"')
PAIR_RE = re.compile(r"([-+]?(?:\d+\.\d+|\d+))\,([-+]?(?:\d+\.\d+|\d+))")
PATH_HEAD_RE = re.compile(r"\s*([-+]?(?:\d+\.\d+|\d+))\s*,\s*([-+]?(?:\d+\.\d+|\d+))")
PATH_NUM_RE = re.compile(r"[-+]?(?:\d+\.\d+|\d+)")
LETTERS_RE = re.compile(r"[A-Za-z]")


def _fmt_paper(v):
    """Intersection, in paper units. Four decimals keeps the segment."""
    s = f"{v:.4f}".rstrip("0").rstrip(".")
    if s in ("-0", "-0.0"):
        return "0"
    return s


def _fmt_tenth(v):
    if isinstance(v, Decimal):
        s = format(v, "f")
        if "." in s:
            s = s.rstrip("0").rstrip(".")
        if s in ("-0", ""):
            return "0"
        return s
    nearest = round(v)
    if abs(v - nearest) < 1e-6:
        return str(int(nearest))
    s = f"{v:.4f}".rstrip("0").rstrip(".")
    if s in ("-0", "-0.0"):
        return "0"
    return s


def _parse_polyline(points):
    parsed = []
    for tok in points.split():
        if "," not in tok:
            continue
        a, b = tok.split(",", 1)
        parsed.append((float(a), float(b), tok))
    return parsed


def _simplify_tokens(parsed):
    """Drop contour samples within 0.1 of the kept segments. End tokens stay."""
    if len(parsed) < 3:
        return [tok for _x, _y, tok in parsed]
    idx = simplify_indices(
        [p[0] for p in parsed],
        [p[1] for p in parsed],
    )
    return [parsed[i][2] for i in idx]


def _polyline_replacement(tag, points):
    parsed = _parse_polyline(points)
    if len(parsed) < 2:
        return tag, 0, 0, None
    outside = False
    for x, y, _tok in parsed:
        if x < -4.0 or x > 1004.0 or y < -4.0 or y > 1004.0:
            outside = True
            break
    if not outside:
        tokens = _simplify_tokens(parsed)
        if len(tokens) == len(parsed):
            return tag, len(parsed), len(parsed), None
        m = POINTS_RE.search(tag)
        new = tag[: m.start(1)] + " ".join(tokens) + tag[m.end(1) :]
        return new, len(parsed), len(tokens), None
    pieces = clip_vertices([(x, y) for x, y, _tok in parsed])
    if not inside_index_ok(parsed, pieces):
        return tag, len(parsed), len(parsed), "inside point dropped"
    rendered = []
    kept = 0
    for piece in pieces:
        rows = []
        for x, y, src in piece:
            if src is not None:
                rows.append((x, y, parsed[src][2]))
            else:
                rows.append((x, y, _fmt_paper(x) + "," + _fmt_paper(y)))
        tokens = _simplify_tokens(rows)
        if len(tokens) >= 2:
            rendered.append(" ".join(tokens))
            kept += len(tokens)
    if not rendered:
        return "", len(parsed), 0, None
    m = POINTS_RE.search(tag)
    tags = []
    for pts in rendered:
        tags.append(tag[: m.start(1)] + pts + tag[m.end(1) :])
    return "\n".join(tags), len(parsed), kept, None


def _decode_tenths(d):
    letters = set(LETTERS_RE.findall(d))
    if not letters <= {"M", "l", "Z", "z"}:
        raise ValueError("unsupported path commands: " + "".join(sorted(letters)))
    subs = []
    for chunk in re.findall(r"M[^M]+", d):
        body = chunk[1:].replace("Z", "").replace("z", "")
        head = PATH_HEAD_RE.match(body)
        if not head:
            raise ValueError("bad path move")
        x = Decimal(head.group(1))
        y = Decimal(head.group(2))
        pts = [(float(x) / 10.0, float(y) / 10.0, x, y)]
        rest = body[head.end() :]
        rel_at = rest.find("l")
        if rel_at >= 0:
            nums = PATH_NUM_RE.findall(rest[rel_at + 1 :])
            if len(nums) % 2:
                raise ValueError("odd path length")
            for i in range(0, len(nums), 2):
                x += Decimal(nums[i])
                y += Decimal(nums[i + 1])
                pts.append((float(x) / 10.0, float(y) / 10.0, x, y))
        if len(pts) >= 2:
            subs.append(pts)
    return subs


def _encode_piece(piece, tenth_pts):
    coords = []
    for x, y, src in piece:
        if src is not None:
            ix = tenth_pts[src][2]
            iy = tenth_pts[src][3]
        else:
            ix = x * 10.0
            iy = y * 10.0
        if coords and abs(coords[-1][0] - ix) < 1e-6 and abs(coords[-1][1] - iy) < 1e-6:
            continue
        coords.append((ix, iy))
    if len(coords) < 2:
        return ""
    parts = [f"M{_fmt_tenth(coords[0][0])},{_fmt_tenth(coords[0][1])}"]
    steps = []
    cx, cy = coords[0]
    for x, y in coords[1:]:
        steps.append(f"{_fmt_tenth(x - cx)},{_fmt_tenth(y - cy)}")
        cx, cy = x, y
    if not steps:
        return ""
    parts.append("l" + " ".join(steps))
    return "".join(parts)


def _path_replacement(tag, d):
    try:
        subs = _decode_tenths(d)
    except ValueError as exc:
        return tag, 0, 0, str(exc)
    if not subs:
        return tag, 0, 0, None
    total = sum(len(sub) for sub in subs)

    def _pieces_for(sub):
        paper = [(x, y) for x, y, _ix, _iy in sub]
        outside = any(x < -4.0 or x > 1004.0 or y < -4.0 or y > 1004.0 for x, y, _a, _b in sub)
        if not outside:
            idx = simplify_indices([p[0] for p in paper], [p[1] for p in paper]) if len(paper) >= 3 else range(len(paper))
            return [[(sub[i][0], sub[i][1], i) for i in idx]], None
        pieces = clip_vertices(paper)
        if not inside_index_ok(paper, pieces):
            return None, "inside point dropped"
        out = []
        for piece in pieces:
            rows = []
            for x, y, src in piece:
                if src is not None:
                    rows.append((x, y, src))
                else:
                    rows.append((x, y, None))
            if len(rows) >= 3:
                idx = simplify_indices([r[0] for r in rows], [r[1] for r in rows])
                rows = [rows[i] for i in idx]
            simplified = []
            for x, y, src in rows:
                if src is None:
                    simplified.append((x, y, None))
                else:
                    simplified.append((sub[src][0], sub[src][1], src))
            out.append(simplified)
        return out, None

    encoded = []
    kept = 0
    for sub in subs:
        pieces, err = _pieces_for(sub)
        if err:
            return tag, total, total, err
        for piece in pieces:
            text = _encode_piece(piece, sub)
            if text:
                encoded.append(text)
                kept += text.count(",")
    if not encoded:
        return "", total, 0, None
    if len(encoded) == 1 and encoded[0] == d:
        return tag, total, total, None
    # Count vertices from the encoded commands rather than the rough guess.
    kept = 0
    for text in encoded:
        kept += text.count(",")
    m = D_RE.search(tag)
    tags = []
    for text in encoded:
        tags.append(tag[: m.start(1)] + text + tag[m.end(1) :])
    return "\n".join(tags), total, kept, None


def _rewrite_tag(tag):
    if tag.startswith("<polyline"):
        m = POINTS_RE.search(tag)
        if not m:
            return tag, 0, 0, "polyline has no points"
        return _polyline_replacement(tag, m.group(1))
    if tag.startswith("<path"):
        m = D_RE.search(tag)
        if not m:
            return tag, 0, 0, "path has no d"
        return _path_replacement(tag, m.group(1))
    return tag, 0, 0, None


def rewrite_text(text):
    """Return (new_text, changed, points_before, points_after, error)."""
    parts = []
    pos = 0
    changed = False
    before = 0
    after = 0
    error = None
    for match in TAG_RE.finditer(text):
        new, n_before, n_after, err = _rewrite_tag(match.group(0))
        before += n_before
        after += n_after
        if err:
            error = err
            return text, False, before, after, error
        if new == match.group(0):
            continue
        changed = True
        end = match.end()
        if new == "" and end < len(text) and text[end] == "\n":
            end += 1
        parts.append(text[pos : match.start()])
        parts.append(new)
        pos = end
    if not changed:
        return text, False, before, after, None
    parts.append(text[pos:])
    return "".join(parts), True, before, after, None


def _gzip_size(data):
    return len(gzip.compress(data, compresslevel=6, mtime=0))


def process_file(path_str, dry_run=False):
    path = Path(path_str)
    raw = path.read_bytes()
    # Contour files are UTF-8 SVG. Keep the original bytes when nothing moves.
    try:
        text = raw.decode("utf-8")
    except UnicodeError:
        return {
            "file": path.name,
            "error": "not utf-8",
            "old": len(raw),
            "new": len(raw),
            "old_gz": _gzip_size(raw),
            "new_gz": _gzip_size(raw),
            "changed": False,
        }
    new_text, changed, before, after, error = rewrite_text(text)
    if error or not changed:
        gz = _gzip_size(raw)
        return {
            "file": path.name,
            "error": error,
            "old": len(raw),
            "new": len(raw),
            "old_gz": gz,
            "new_gz": gz,
            "points_before": before,
            "points_after": after,
            "changed": False,
        }
    new_raw = new_text.encode("utf-8")
    if not dry_run:
        tmp = path.with_suffix(".svg.clipping")
        tmp.write_bytes(new_raw)
        os.replace(tmp, path)
    return {
        "file": path.name,
        "error": None,
        "old": len(raw),
        "new": len(new_raw),
        "old_gz": _gzip_size(raw),
        "new_gz": _gzip_size(new_raw),
        "points_before": before,
        "points_after": after,
        "changed": True,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--jobs", type=int, default=max(1, min(4, os.cpu_count() or 1)))
    parser.add_argument("--report", type=Path, default=Path("/tmp/frontal-clip-report.json"))
    args = parser.parse_args()
    files = sorted(
        p for p in FRONTAL.glob("*.svg") if not p.name.endswith(".wash.svg")
    )
    print(f"files {len(files)} dry_run {args.dry_run}", flush=True)
    rows = []
    # Large sheets dominate memory. One process keeps the peak modest;
    # a small pool is still worth it on the long tail of smaller files.
    if args.jobs <= 1:
        for i, path in enumerate(files, 1):
            row = process_file(str(path), args.dry_run)
            rows.append(row)
            if i % 50 == 0 or row["changed"] and row["old"] > 20_000_000:
                print(
                    f"{i}/{len(files)} {row['file']} {row['old']} -> {row['new']}",
                    flush=True,
                )
    else:
        with ProcessPoolExecutor(max_workers=args.jobs) as pool:
            futs = [pool.submit(process_file, str(p), args.dry_run) for p in files]
            for i, fut in enumerate(futs, 1):
                row = fut.result()
                rows.append(row)
                if i % 40 == 0 or (row["changed"] and row["old"] > 20_000_000):
                    print(
                        f"{i}/{len(files)} {row['file']} {row['old']} -> {row['new']}",
                        flush=True,
                    )
    rows.sort(key=lambda r: -r["old"])
    changed = [r for r in rows if r["changed"]]
    errors = [r for r in rows if r.get("error")]
    summary = {
        "files": len(rows),
        "changed": len(changed),
        "unchanged": len(rows) - len(changed),
        "errors": errors,
        "old": sum(r["old"] for r in rows),
        "new": sum(r["new"] for r in rows),
        "old_gz": sum(r["old_gz"] for r in rows),
        "new_gz": sum(r["new_gz"] for r in rows),
        "rows": rows,
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(summary))
    print(
        "changed",
        summary["changed"],
        "old",
        summary["old"],
        "new",
        summary["new"],
        "old_gz",
        summary["old_gz"],
        "new_gz",
        summary["new_gz"],
        "errors",
        len(errors),
        flush=True,
    )
    if errors:
        for row in errors[:20]:
            print("ERROR", row["file"], row["error"], flush=True)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
