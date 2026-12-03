"""Write the shared sprite and the per-rug drawing file."""

import json
from pathlib import Path

from draw.catalog import catalog
from draw.motifs import all_symbols as motif_symbols
from draw.structures import all_symbols as structure_symbols

ROOT = Path(__file__).resolve().parents[1]
SPRITE = ROOT / "data" / "plates" / "sprite.svg"
DRAWINGS = ROOT / "data" / "drawings.json"


def collect():
    symbols = structure_symbols() + motif_symbols()
    views = {}
    chunks = []
    for sid, viewbox, body in symbols:
        if sid in views:
            raise SystemExit(f"duplicate symbol: {sid}")
        views[sid] = viewbox
        chunks.append(f'    <symbol id="{sid}" viewBox="{viewbox}">{body}</symbol>')
    return views, chunks


def _need(views, spec, where):
    for key in ("motifs", "structure"):
        for item in spec.get(key) or []:
            sid = item["symbol"]
            if sid not in views:
                raise SystemExit(f"{where} uses unknown symbol {sid}")
            item["viewBox"] = views[sid]


def emit():
    views, chunks = collect()
    data = catalog()
    rugs = json.loads((ROOT / "data" / "rugs.json").read_text(encoding="utf-8"))
    covered = set(data)
    for rug in rugs:
        rid = rug["id"]
        if rug.get("plate"):
            continue
        if rid not in covered:
            raise SystemExit(f"no drawing entry for {rid}")
        _need(views, data[rid], rid)
    extra = covered - {rug["id"] for rug in rugs}
    if extra:
        raise SystemExit(f"drawing entries for unknown rugs: {sorted(extra)}")

    # Plates outside drawings.json still have to resolve.
    for path in (ROOT / "data" / "opening.json", ROOT / "data" / "plates" / "baluch.json"):
        blob = json.loads(path.read_text(encoding="utf-8"))
        found = []

        def walk(node):
            if isinstance(node, dict):
                if "symbol" in node:
                    found.append(node["symbol"])
                for value in node.values():
                    walk(value)
            elif isinstance(node, list):
                for value in node:
                    walk(value)

        walk(blob)
        for sid in found:
            if sid not in views:
                raise SystemExit(f"{path.name} uses unknown symbol {sid}")

    sprite = (
        '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true">\n'
        "  <!--\n"
        "    Instruction-book plates. Black ink #111 on white. Mid-weight stroke.\n"
        "    Strands are hollow. The working yarn is stippled. No colour:\n"
        "    rug colours stay in the chips. Figure numbers are added in the page,\n"
        "    in order, so they are not baked into the symbol.\n"
        "  -->\n"
        "  <defs>\n"
        + "\n".join(chunks)
        + "\n  </defs>\n</svg>\n"
    )
    SPRITE.write_text(sprite, encoding="utf-8")
    DRAWINGS.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {SPRITE.name} ({len(views)} symbols) and {DRAWINGS.name} ({len(data)} rugs)")
