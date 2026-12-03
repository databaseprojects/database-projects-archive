"""Weave and motif schematics. The SVG file is the drawing; the caption is data."""

from pathlib import Path

from templates.empty_slot import esc

ROOT = Path(__file__).resolve().parents[1]


def render(schematic):
    if not schematic or not schematic.get("src"):
        return ""
    path = ROOT / schematic["src"]
    svg = path.read_text(encoding="utf-8").strip()
    caption = esc(schematic.get("caption") or "")
    return (
        '<div class="rk-row"><figure class="rk-fig">'
        f"{svg}<figcaption class=\"rk-cap\">{caption}</figcaption>"
        "</figure></div>"
    )
