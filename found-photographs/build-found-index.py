#!/usr/bin/env python3
"""Build the compact Found Photographs index.

Reads found-photographs/photo-tags.json. On the first run it also reads the
tiles already in found-photographs/index.html (front, back, aspect, Street
View). Later runs keep those rows and append photographs that are new in
photo-tags.json. A row with no aspect ratio is measured from the public
w_200 image; if that request fails the row uses 0.85.

Writes found-photographs/data/index.v1.json and prints its size. Exits with
an error if a 622-by-32 copy of the index gzips to more than 250 KB.
"""

import gzip
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HTML_PATH = ROOT / "index.html"
TAGS_PATH = ROOT / "photo-tags.json"
CLUMPS_PATH = ROOT / "tag-clumps.json"
OUT_PATH = ROOT / "data" / "index.v1.json"
# Shown ahead of every meaning group. Not featuredTags: that list stays
# black-and-white, colour, sepia, and does not include colour shift.
BAR_TOP = (
    "black-and-white",
    "colour",
    "colour shift",
    "sepia",
)

CLUMP_ORDER = (
    "objects and furniture",
    "homes",
    "other buildings and structures",
    "animals",
    "vehicles",
    "landscape and water",
    "plants",
    "events and activities",
    "wearables",
    "people",
    "documents and print",
    "sky and weather",
    "setting",
    "print colour",
)

THUMB = (
    "https://res.cloudinary.com/{cloud}/image/upload/f_auto/q_auto/"
    "c_limit%2Cw_{w}%2Ch_{w}/found-photographs/found-photographs/{key}.jpg"
)
WIDTHS = [200, 400, 800]
GZIP_LIMIT = 250 * 1024
FALLBACK_AR = 0.85


def add_id(keys, value):
    """Same id strings as addId in js/found.js."""
    raw = str(value or "").strip()
    if not raw:
        return
    keys.add(raw)
    path = raw
    mark = "/image/upload/"
    at = raw.find(mark)
    if at >= 0:
        parts = raw[at + len(mark):].split("?")[0].split("/")
        if parts and parts[0] and not parts[0].startswith("found-") and not parts[0].startswith("FastFoto"):
            parts = parts[1:]
        if parts:
            parts[-1] = re.sub(r"\.(jpe?g|png|webp|gif)$", "", parts[-1], flags=re.I)
            path = "/".join(parts)
            if path:
                keys.add(path)
    base = re.sub(r"\.(jpe?g|png|webp|gif)$", "", path.split("/")[-1], flags=re.I)
    if base:
        keys.add(base)
    if re.search(r"_tagged$", base or "", flags=re.I):
        keys.add(re.sub(r"_tagged$", "", base, flags=re.I))
        stripped = re.sub(r"_tagged$", "", path, count=1, flags=re.I)
        if stripped:
            keys.add(stripped)


def file_key(value):
    raw = str(value or "").strip()
    if not raw:
        return ""
    base = raw.split("?")[0].rstrip("/").split("/")[-1]
    return re.sub(r"\.(jpe?g|png|webp|gif)$", "", base, flags=re.I)


def entry_ids(entry):
    keys = set()
    add_id(keys, entry.get("publicId") or "")
    add_id(keys, entry.get("file") or "")
    return keys


def attr(attrs, name):
    hit = re.search(r'\b' + re.escape(name) + r'="([^"]*)"', attrs)
    return hit.group(1) if hit else ""


def parse_tiles(html):
    tiles = []
    for match in re.finditer(r"<figure\b([^>]*)>", html):
        attrs = match.group(1)
        style = attr(attrs, "style")
        ar_match = re.search(r"--fp-ar:\s*([0-9.]+)", style)
        ar = int(round(float(ar_match.group(1)) * 10000)) if ar_match else None
        tiles.append({
            "order": int(attr(attrs, "data-order") or len(tiles) + 1),
            "key": file_key(attr(attrs, "data-front")),
            "bk": file_key(attr(attrs, "data-back")),
            "ar": ar,
            "sv": attr(attrs, "data-sv"),
        })
    tiles.sort(key=lambda tile: tile["order"])
    return tiles


def back_key(entry):
    back = entry.get("back") or {}
    if not isinstance(back, dict):
        return ""
    return file_key(back.get("publicId") or "") or file_key(back.get("file") or "")


def front_key(entry):
    return file_key(entry.get("file") or "") or file_key(entry.get("publicId") or "")


def unique_tags(entry):
    seen = set()
    out = []
    for tag in entry.get("tags") or []:
        if not tag or tag in seen:
            continue
        seen.add(tag)
        out.append(tag)
    return out


def jpeg_size(data):
    if len(data) < 4 or data[0:2] != b"\xff\xd8":
        return None
    i = 2
    sof = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}
    while i + 8 < len(data):
        if data[i] != 0xFF:
            i += 1
            continue
        while i < len(data) and data[i] == 0xFF:
            i += 1
        if i >= len(data):
            break
        marker = data[i]
        i += 1
        if marker in (0xD8, 0xD9, 0x01) or 0xD0 <= marker <= 0xD7:
            continue
        if i + 2 > len(data):
            break
        length = int.from_bytes(data[i:i + 2], "big")
        if marker in sof and i + 7 <= len(data):
            height = int.from_bytes(data[i + 3:i + 5], "big")
            width = int.from_bytes(data[i + 5:i + 7], "big")
            if width > 0 and height > 0:
                return width, height
        i += length
    return None


def fetch_aspect(cloud, key):
    url = (
        "https://res.cloudinary.com/" + cloud +
        "/image/upload/f_jpg,q_auto,c_limit,w_200,h_200/"
        "found-photographs/found-photographs/" + key + ".jpg"
    )
    try:
        with urllib.request.urlopen(url, timeout=12) as res:
            size = jpeg_size(res.read())
        if not size:
            raise ValueError("not a jpeg")
        width, height = size
        return int(round((width / height) * 10000))
    except Exception as exc:
        print("warning: aspect ratio unavailable for %s (%s); using 0.85" % (key, exc), file=sys.stderr)
        return int(round(FALLBACK_AR * 10000))


def match_index(photos, key):
    hits = []
    for index, entry in enumerate(photos):
        if key and key in entry_ids(entry):
            hits.append(index)
    for index in hits:
        if file_key(photos[index].get("file") or "") == key:
            return index
    return hits[0] if hits else None


def clump_rank():
    """Map each named tag to a rank that preserves list order in tag-clumps.json.

    Tags in earlier CLUMP_ORDER groups come first. Within a group, the order
    written in tag-clumps.json is kept (needed so animal types sit beside
    their parent rather than sorting A-Z across all animals). Unlisted tags
    sort after every named clump, A-Z.
    """
    if not CLUMPS_PATH.exists():
        return {}
    data = json.loads(CLUMPS_PATH.read_text(encoding="utf-8"))
    rank = {}
    n = 0
    for tag in BAR_TOP:
        if tag and tag not in rank:
            n += 1
            rank[tag] = n
    for name in CLUMP_ORDER:
        for tag in data.get(name) or []:
            if tag and tag not in rank:
                n += 1
                rank[tag] = n
    return rank


def sort_key(tag, rank):
    after = (max(rank.values()) if rank else 0) + 1
    return (rank.get(tag, after), tag.casefold(), tag)


def order_vocab(vocab, tgs, rank):
    """Rebuild the tags array in clump order and remap per-photo indexes."""
    new = sorted(vocab, key=lambda tag: sort_key(tag, rank))
    remap = {old: i for i, old in enumerate(new)}
    # remap by position in the old vocab
    pos = [remap[name] for name in vocab]
    new_tgs = []
    for row in tgs:
        new_tgs.append([pos[i] for i in row])
    return new, new_tgs


def sort_names(names):
    """A–Z, case-insensitive, for featuredTags and tag group lists."""
    return sorted(list(names or []), key=lambda tag: (tag.casefold(), tag))


def tag_ids(names, vocab, vocab_at):
    ids = []
    for name in names:
        if name not in vocab_at:
            vocab_at[name] = len(vocab)
            vocab.append(name)
        ids.append(vocab_at[name])
    return ids


def rows_from_tiles(tiles, photos):
    rows = []
    used = set()
    for tile in tiles:
        photo_at = match_index(photos, tile["key"])
        if photo_at is not None:
            used.add(photo_at)
        rows.append({
            "key": tile["key"],
            "bk": tile["bk"],
            "ar": tile["ar"],
            "sv": tile["sv"],
            "photo": photo_at,
        })
    return rows, used


def rows_from_index(previous, photos):
    rows = []
    used = set()
    sv = previous.get("sv") or {}
    loc = previous.get("loc") or {}
    for index, key in enumerate(previous.get("key") or []):
        photo_at = match_index(photos, key)
        if photo_at is not None:
            used.add(photo_at)
        ar = previous["ar"][index] if index < len(previous.get("ar") or []) else None
        bk = previous["bk"][index] if index < len(previous.get("bk") or []) else ""
        rows.append({
            "key": key,
            "bk": bk or "",
            "ar": ar,
            "sv": sv.get(str(index), ""),
            "loc": loc.get(str(index)),
            "photo": photo_at,
            "old_tg": (previous.get("tg") or [None])[index] if index < len(previous.get("tg") or []) else None,
        })
    return rows, used


def append_new(rows, photos, used, cloud, fetch_ar):
    for index, entry in enumerate(photos):
        if index in used:
            continue
        key = front_key(entry)
        if not key:
            continue
        rows.append({
            "key": key,
            "bk": back_key(entry),
            "ar": fetch_ar(cloud, key),
            "sv": "",
            "photo": index,
        })


def build(tags, tiles, previous=None, fetch_ar=None):
    photos = tags.get("photos") or []
    cloud = tags.get("cloudName") or (previous or {}).get("cloud") or "vtyvhdpv"
    if fetch_ar is None:
        fetch_ar = fetch_aspect
    if previous and previous.get("key"):
        rows, used = rows_from_index(previous, photos)
        vocab = list(previous.get("tags") or [])
    else:
        rows, used = rows_from_tiles(tiles or [], photos)
        vocab = []
    append_new(rows, photos, used, cloud, fetch_ar)
    vocab_at = {name: i for i, name in enumerate(vocab)}
    keys = []
    bks = []
    ars = []
    tgs = []
    sv = {}
    loc = {}
    for index, row in enumerate(rows):
        keys.append(row["key"])
        bks.append(row["bk"] or "")
        ar = row["ar"]
        if not isinstance(ar, int):
            ar = fetch_ar(cloud, row["key"])
        ars.append(int(ar))
        photo_at = row.get("photo")
        if photo_at is None:
            tgs.append(list(row.get("old_tg") or []))
        else:
            tgs.append(tag_ids(unique_tags(photos[photo_at]), vocab, vocab_at))
        if row.get("sv"):
            sv[str(index)] = row["sv"]
        if row.get("loc"):
            loc[str(index)] = row["loc"]
    # Prints with the scanner bed cut away (transparent PNG under cutouts/).
    # Carried from the previous index, kept only for keys still present.
    present = set(keys)
    cut = sorted(k for k in ((previous or {}).get("co") or []) if k in present)
    # Second batch, cut by edge detection (transparent PNG under cutouts-v2/).
    cut2 = sorted(k for k in ((previous or {}).get("co2") or []) if k in present)
    rank = clump_rank()
    vocab, tgs = order_vocab(vocab, tgs, rank)
    featured = sort_names(tags.get("featuredTags") or [])
    groups = [sort_names(group) for group in (tags.get("tagGroups") or [])]
    return {
        "v": 1,
        "cloud": cloud,
        "n": len(keys),
        "thumb": THUMB,
        "widths": WIDTHS,
        "key": keys,
        "bk": bks,
        "ar": ars,
        "tg": tgs,
        "tags": vocab,
        "sv": sv,
        "loc": loc,
        "co": cut,
        "co2": cut2,
        "featuredTags": featured,
        "minTagCount": tags.get("minTagCount", 3),
        "tagGroups": groups,
    }


def scaled_payload(index, times):
    out = {
        "v": index["v"],
        "cloud": index["cloud"],
        "n": index["n"] * times,
        "thumb": index["thumb"],
        "widths": index["widths"],
        "key": [],
        "bk": [],
        "ar": [],
        "tg": [],
        "tags": index["tags"],
        "sv": index.get("sv") or {},
        "loc": index.get("loc") or {},
        "co": index.get("co") or [],
        "co2": index.get("co2") or [],
        "featuredTags": index.get("featuredTags") or [],
        "minTagCount": index.get("minTagCount", 3),
        "tagGroups": index.get("tagGroups") or [],
    }
    for copy in range(times):
        suffix = "" if copy == 0 else ("~" + str(copy))
        for i, key in enumerate(index["key"]):
            out["key"].append(key + suffix)
            back = index["bk"][i]
            out["bk"].append((back + suffix) if back else "")
            out["ar"].append(index["ar"][i])
            out["tg"].append(index["tg"][i])
    return json.dumps(out, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def dump(index):
    return json.dumps(index, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def main():
    tags = json.loads(TAGS_PATH.read_text(encoding="utf-8"))
    previous = None
    tiles = []
    if OUT_PATH.exists():
        previous = json.loads(OUT_PATH.read_text(encoding="utf-8"))
    else:
        tiles = parse_tiles(HTML_PATH.read_text(encoding="utf-8"))
    index = build(tags, tiles, previous)
    raw = dump(index)
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_bytes(raw)
    gz = len(gzip.compress(raw, 9))
    scaled = scaled_payload(index, 32)
    scaled_gz = len(gzip.compress(scaled, 9))
    print("index %s" % OUT_PATH.relative_to(ROOT.parent))
    print("photographs %d" % index["n"])
    print("bytes %d" % len(raw))
    print("gzip %d" % gz)
    print("scale %d gzip %d" % (index["n"] * 32, scaled_gz))
    if scaled_gz > GZIP_LIMIT:
        print("FAIL gzip %d exceeds %d at %d photographs" % (scaled_gz, GZIP_LIMIT, index["n"] * 32), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
