#!/usr/bin/env python3
"""Step 2 acceptance: compact index matches today's tiles and stays under 250 KB gzip at 622 x 32."""

import gzip
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "found-photographs" / "build-found-index.py"
OUT = ROOT / "found-photographs" / "data" / "index.v1.json"
TAGS = ROOT / "found-photographs" / "photo-tags.json"
HTML = ROOT / "found-photographs" / "index.html"


def load_builder():
    spec = importlib.util.spec_from_file_location("build_found_index", SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def fail(msg):
    print("FAIL " + msg, file=sys.stderr)
    sys.exit(1)


def main():
    if not OUT.exists():
        fail("index missing")
    proc = subprocess.run([sys.executable, str(SCRIPT)], cwd=str(ROOT), capture_output=True, text=True)
    sys.stdout.write(proc.stdout)
    sys.stderr.write(proc.stderr)
    if proc.returncode != 0:
        fail("builder exited %d" % proc.returncode)
    index = json.loads(OUT.read_text(encoding="utf-8"))
    tags = json.loads(TAGS.read_text(encoding="utf-8"))
    mod = load_builder()
    if index["v"] != 1 or index["cloud"] != "vtyvhdpv" or index["n"] != 622:
        fail("header %s" % {k: index[k] for k in ("v", "cloud", "n")})
    if index["n"] != len(index["key"]) or index["n"] != len(index["bk"]) or index["n"] != len(index["ar"]) or index["n"] != len(index["tg"]):
        fail("column lengths differ")
    if index["thumb"] != mod.THUMB or index["widths"] != [200, 400, 800]:
        fail("thumb template")
    if index["key"][0] != "FastFoto_2026_08_0018_a":
        fail("first key " + index["key"][0])
    if index["bk"][0] != "FastFoto_2026_08_0018_b_sharp":
        fail("first back " + index["bk"][0])
    if index["ar"][0] != 7288:
        fail("first aspect %s" % index["ar"][0])
    if index["featuredTags"] != tags["featuredTags"] or index["minTagCount"] != tags["minTagCount"] or index["tagGroups"] != tags["tagGroups"]:
        fail("tag bar fields were not copied")
    raw = OUT.read_bytes()
    if b"\n" in raw or b" " in raw.strip():
        # Spaces inside strings are fine; a space after a colon is not.
        if b": " in raw or b", " in raw:
            fail("index is not minified")
    if list(index["sv"]) != ["8"] or "google.com/maps" not in index["sv"]["8"]:
        fail("street view was not kept for photograph 8")
    missing = 0
    for i, key in enumerate(index["key"]):
        photo_at = mod.match_index(tags["photos"], key)
        if photo_at is None:
            missing += 1
            continue
        names = [index["tags"][n] for n in index["tg"][i]]
        want = mod.unique_tags(tags["photos"][photo_at])
        if names != want:
            fail("tags for %s" % key)
    if missing:
        fail("%d rows had no photo-tags entry" % missing)
    gz = len(gzip.compress(raw, 9))
    scaled = mod.scaled_payload(index, 32)
    scaled_gz = len(gzip.compress(scaled, 9))
    if len(scaled) < 1000:
        fail("scaled payload empty")
    if scaled_gz > 250 * 1024:
        fail("scaled gzip %d exceeds 250 KB" % scaled_gz)
    first = OUT.read_bytes()
    proc = subprocess.run([sys.executable, str(SCRIPT)], cwd=str(ROOT), capture_output=True, text=True)
    sys.stdout.write(proc.stdout)
    if proc.returncode != 0:
        fail("second build exited %d" % proc.returncode)
    if OUT.read_bytes() != first:
        fail("second build changed an existing index")
    extra = json.loads(json.dumps(tags))
    extra["photos"] = list(extra["photos"]) + [{
        "file": "FastFoto_test_append_a",
        "publicId": "found-photographs/found-photographs/FastFoto_test_append_a",
        "tags": ["house", "brand-new-tag"],
        "back": {"file": "FastFoto_test_append_b", "publicId": "found-photographs/found-photographs/FastFoto_test_append_b_sharp"},
    }]
    warned = []

    def no_network(cloud, key):
        warned.append(key)
        return 8500

    nxt = mod.build(extra, [], previous=index, fetch_ar=no_network)
    if nxt["n"] != 623:
        fail("append produced n=%s" % nxt["n"])
    if nxt["key"][:622] != index["key"] or nxt["ar"][:622] != index["ar"] or nxt["bk"][:622] != index["bk"]:
        fail("append rewrote existing rows")
    if nxt["key"][-1] != "FastFoto_test_append_a" or nxt["bk"][-1] != "FastFoto_test_append_b_sharp":
        fail("appended identity")
    if nxt["ar"][-1] != 8500 or warned != ["FastFoto_test_append_a"]:
        fail("fallback aspect was not used")
    if nxt["tags"][nxt["tg"][-1][-1]] != "brand-new-tag":
        fail("new tag was not appended to the vocabulary")
    if nxt["tags"][:len(index["tags"])] != index["tags"]:
        fail("existing tag ids moved")
    print("gzip %d" % gz)
    print("scale 19904 gzip %d" % scaled_gz)
    print("PASS step 2 index")


if __name__ == "__main__":
    main()
