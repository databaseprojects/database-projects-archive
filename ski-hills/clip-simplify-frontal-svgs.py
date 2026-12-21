#!/usr/bin/env python3
"""Clip and simplify stored bird's-eye contour geometry.

DEM rasters for a full rebuild are not in this checkout, so this rewrites
the contour polylines and paths already in ski-hills/frontal/*.svg. It uses
the same rectangle, intersection and Douglas-Peucker tolerance as
build-frontal.py (clip_contours.py). Tree layers, washes, runs, lifts,
masks, colours and every other element are copied through unchanged.
Wash files are left alone.

    python3 ski-hills/clip-simplify-frontal-svgs.py
    python3 ski-hills/clip-simplify-frontal-svgs.py --dry-run
"""
from __future__ import annotations

import argparse
import gzip
import json
import os
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from clip_contours import (
    CONTOUR_SIMPLIFY_TOL,
    clip_vertices,
    inside_index_ok,
    simplify_indices,
)
from lean_paths import compact_points

FRONTAL = ROOT / "frontal"
# Classed contours, plus the unclassed polylines on the older grass-mountain
# sheet (that file has no run or lift elements; every polyline is a contour).
TAG_RE = re.compile(
    r"<(?:polyline|path)\b[^>]*\bsh-frontal-contour\b[^>]*>"
    r"|<polyline\b(?![^>]*\bclass=)[^>]*>"
)
POINTS_RE = re.compile(r'\bpoints="([^"]*)"')
D_RE = re.compile(r'\bd="([^"]*)"')
PATH_HEAD_RE = re.compile(r"\s*([-+]?(?:\d+\.\d+|\d+))\s*,\s*([-+]?(?:\d+\.\d+|\d+))")
PATH_NUM_RE = re.compile(r"[-+]?(?:\d+\.\d+|\d+)")
LETTERS_RE = re.compile(r"[A-Za-z]")
TAG_NAME_RE = re.compile(r"<[^>]+>")


def _fmt_paper(v):
    """Intersection, in paper units. Four decimals keeps the segment."""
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


def _simplify_piece(piece, tolerance):
    idx = simplify_indices([p[0] for p in piece], [p[1] for p in piece], tolerance)
    kept = []
    for i in idx:
        x, y, src = piece[i]
        if kept and abs(kept[-1][0] - x) <= 1e-9 and abs(kept[-1][1] - y) <= 1e-9:
            continue
        kept.append((x, y, src))
    return kept


def _encode_polyline_piece(piece, parsed):
    tokens = []
    for x, y, src in piece:
        if src is not None:
            tokens.append(parsed[src][2])
        else:
            tokens.append(_fmt_paper(x) + "," + _fmt_paper(y))
    # A snapped intersection can land on the neighbouring sample.
    deduped = [tokens[0]]
    for tok in tokens[1:]:
        if tok != deduped[-1]:
            deduped.append(tok)
    if len(deduped) < 2:
        return ""
    return " ".join(deduped)


def _polyline_replacement(tag, points, tolerance):
    parsed = _parse_polyline(points)
    if len(parsed) < 2:
        return tag, 0, 0, None
    xy = [(x, y) for x, y, _tok in parsed]
    pieces = clip_vertices(xy)
    if not inside_index_ok(xy, pieces):
        return tag, len(parsed), len(parsed), "inside point dropped"
    if (
        len(pieces) == 1
        and all(src is not None for _x, _y, src in pieces[0])
        and [src for _x, _y, src in pieces[0]] == list(range(len(parsed)))
    ):
        simplified = _simplify_piece(pieces[0], tolerance)
        if len(simplified) == len(pieces[0]):
            return tag, len(parsed), len(parsed), None
    rendered = []
    kept = 0
    for piece in pieces:
        simplified = _simplify_piece(piece, tolerance)
        text = _encode_polyline_piece(simplified, parsed)
        if text:
            rendered.append(text)
            kept += text.count(" ") + 1
    if not rendered:
        return "", len(parsed), 0, None
    m = POINTS_RE.search(tag)
    prefix = tag[: m.start(1)]
    suffix = tag[m.end(1) :]
    tags = [prefix + pts + suffix for pts in rendered]
    return "\n".join(tags), len(parsed), kept, None


def _decode_tenths(d):
    letters = set(LETTERS_RE.findall(d))
    if not letters <= {"M", "l", "Z", "z"}:
        raise ValueError("unsupported path commands: " + "".join(sorted(letters)))
    subs = []
    for chunk in re.findall(r"M[^M]+", d):
        closed = "Z" in chunk or "z" in chunk
        body = chunk[1:].replace("Z", "").replace("z", "")
        head = PATH_HEAD_RE.match(body)
        if not head:
            raise ValueError("bad path move")
        x = float(head.group(1))
        y = float(head.group(2))
        tenths = [(x, y)]
        pts = [(x / 10.0, y / 10.0)]
        rest = body[head.end() :]
        rel_at = rest.find("l")
        if rel_at >= 0:
            nums = PATH_NUM_RE.findall(rest[rel_at + 1 :])
            if len(nums) % 2:
                raise ValueError("odd path length")
            for i in range(0, len(nums), 2):
                x += float(nums[i])
                y += float(nums[i + 1])
                tenths.append((x, y))
                pts.append((x / 10.0, y / 10.0))
        if len(pts) >= 2:
            subs.append((pts, tenths, closed))
    return subs


def _encode_path_piece(piece, tenths):
    coords = []
    for x, y, src in piece:
        if src is not None:
            px = tenths[src][0] / 10.0
            py = tenths[src][1] / 10.0
        else:
            px, py = x, y
        if coords and abs(coords[-1][0] - px) <= 1e-9 and abs(coords[-1][1] - py) <= 1e-9:
            continue
        coords.append((px, py))
    if len(coords) < 2:
        return "", 0
    return compact_points(coords, close=False), len(coords)


def _path_replacement(tag, d, tolerance):
    try:
        subs = _decode_tenths(d)
    except ValueError as exc:
        return tag, 0, 0, str(exc)
    originals = re.findall(r"M[^M]+", d)
    if not subs:
        return tag, 0, 0, None
    if len(originals) != len(subs):
        return tag, 0, 0, "subpath count mismatch"
    total = sum(len(pts) for pts, _tenths, _closed in subs)
    encoded = []
    kept = 0
    changed = False
    for (pts, tenths, closed), original in zip(subs, originals):
        pieces = clip_vertices(pts)
        if not inside_index_ok(pts, pieces):
            return tag, total, total, "inside point dropped"
        whole = (
            len(pieces) == 1
            and all(src is not None for _x, _y, src in pieces[0])
            and [src for _x, _y, src in pieces[0]] == list(range(len(pts)))
        )
        if whole and not closed:
            simplified = _simplify_piece(pieces[0], tolerance)
            if len(simplified) == len(pieces[0]):
                encoded.append(original)
                kept += len(pts)
                continue
            text, n = _encode_path_piece(simplified, tenths)
            if text:
                encoded.append(text)
                kept += n
            changed = True
            continue
        if whole and closed:
            ring = [(p[0], p[1]) for p in pieces[0]]
            ring.append(ring[0])
            idx = simplify_indices([p[0] for p in ring], [p[1] for p in ring], tolerance)
            ring_s = []
            for i in idx:
                if ring_s and ring_s[-1] == ring[i]:
                    continue
                ring_s.append(ring[i])
            if ring_s and ring_s[0] == ring_s[-1]:
                ring_s.pop()
            if len(ring_s) == len(pts):
                encoded.append(original)
                kept += len(pts)
                continue
            if len(ring_s) >= 2:
                encoded.append(compact_points(ring_s, close=True))
                kept += len(ring_s)
            changed = True
            continue
        changed = True
        for piece in pieces:
            simplified = _simplify_piece(piece, tolerance)
            text, n = _encode_path_piece(simplified, tenths)
            if text:
                encoded.append(text)
                kept += n
    if not encoded:
        return "", total, 0, None
    if not changed:
        return tag, total, total, None
    new_d = "".join(encoded)
    if new_d == d:
        return tag, total, kept, None
    m = D_RE.search(tag)
    return tag[: m.start(1)] + new_d + tag[m.end(1) :], total, kept, None


def _rewrite_tag(tag, tolerance):
    if tag.startswith("<polyline"):
        m = POINTS_RE.search(tag)
        if not m:
            return tag, 0, 0, "polyline has no points"
        return _polyline_replacement(tag, m.group(1), tolerance)
    if tag.startswith("<path"):
        m = D_RE.search(tag)
        if not m:
            return tag, 0, 0, "path has no d"
        return _path_replacement(tag, m.group(1), tolerance)
    return tag, 0, 0, None


def _outside_tags(text):
    return TAG_NAME_RE.findall(TAG_RE.sub("", text))


def rewrite_text(text, tolerance):
    """Return (new_text, changed, points_before, points_after, error)."""
    parts = []
    pos = 0
    changed = False
    before = 0
    after = 0
    for match in TAG_RE.finditer(text):
        new, n_before, n_after, err = _rewrite_tag(match.group(0), tolerance)
        before += n_before
        after += n_after
        if err:
            return text, False, before, after, err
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
    new_text = "".join(parts)
    if _outside_tags(new_text) != _outside_tags(text):
        return text, False, before, after, "non-contour markup changed"
    return new_text, True, before, after, None


def _gzip_size(data):
    return len(gzip.compress(data, compresslevel=6, mtime=0))


def process_file(path_str, dry_run=False, tolerance=CONTOUR_SIMPLIFY_TOL):
    path = Path(path_str)
    raw = path.read_bytes()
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
    new_text, changed, before, after, error = rewrite_text(text, tolerance)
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
    parser.add_argument("--jobs", type=int, default=max(1, min(2, os.cpu_count() or 1)))
    parser.add_argument("--tolerance", type=float, default=CONTOUR_SIMPLIFY_TOL)
    parser.add_argument("--only", action="append", default=[])
    parser.add_argument("--report", type=Path, default=Path("/tmp/frontal-clip-simplify-report.json"))
    args = parser.parse_args()
    files = sorted(p for p in FRONTAL.glob("*.svg") if not p.name.endswith(".wash.svg"))
    if args.only:
        want = set(args.only)
        files = [p for p in files if p.name in want]
    print(f"files {len(files)} dry_run {args.dry_run} tol {args.tolerance}", flush=True)
    rows = []
    if args.jobs <= 1 or len(files) <= 1:
        for i, path in enumerate(files, 1):
            row = process_file(str(path), args.dry_run, args.tolerance)
            rows.append(row)
            if i % 40 == 0 or row.get("error") or (row["changed"] and row["old"] > 8_000_000):
                print(
                    f"{i}/{len(files)} {row['file']} {row['old']} -> {row['new']} pts {row.get('points_before')} -> {row.get('points_after')}",
                    flush=True,
                )
    else:
        with ProcessPoolExecutor(max_workers=args.jobs) as pool:
            futs = [pool.submit(process_file, str(p), args.dry_run, args.tolerance) for p in files]
            for i, fut in enumerate(futs, 1):
                row = fut.result()
                rows.append(row)
                if i % 40 == 0 or row.get("error") or (row["changed"] and row["old"] > 8_000_000):
                    print(
                        f"{i}/{len(files)} {row['file']} {row['old']} -> {row['new']} pts {row.get('points_before')} -> {row.get('points_after')}",
                        flush=True,
                    )
    rows.sort(key=lambda r: -r["old"])
    changed = [r for r in rows if r["changed"]]
    errors = [r for r in rows if r.get("error")]
    summary = {
        "files": len(rows),
        "changed": len(changed),
        "unchanged": len(rows) - len(changed),
        "tolerance": args.tolerance,
        "errors": [{"file": r["file"], "error": r["error"]} for r in errors],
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
