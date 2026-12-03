"""Shared weave-illustration template. One renderer for every rug.

Existing motif schematics stay on the schematic field. This slot is the
later weave drawing, and it is empty until that drawing is filled in.
"""

import json
from pathlib import Path

from templates.empty_slot import empty_slot, esc
from templates.schematic import render as render_schematic

ROOT = Path(__file__).resolve().parents[1]


def _spec(rug_id):
    if not rug_id:
        return {}
    path = ROOT / "data" / "drawings.json"
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8")).get(rug_id) or {}


def render(value, rug_id=None):
    spec = _spec(rug_id)
    if spec.get("structure") or spec.get("structureGaps"):
        from templates.plates import drawn, gap

        glyphs = "".join(drawn(item) for item in spec.get("structure") or [])
        gaps = "".join(
            gap(item.get("label") or "", item.get("why"), item.get("source"))
            for item in spec.get("structureGaps") or []
        )
        return f'<div class="rk-glyphs">{glyphs}</div><div class="rk-gaps">{gaps}</div>'
    if value is None or value == "":
        return empty_slot("Weave illustration", "Not in the source.")
    if isinstance(value, str):
        return esc(value)
    if isinstance(value, dict) and value.get("src"):
        return render_schematic(value)
    text = (value or {}).get("text") if isinstance(value, dict) else ""
    if not text:
        why = (value or {}).get("why") if isinstance(value, dict) else None
        return empty_slot("Weave illustration", why or "Not in the source.")
    return esc(text)
