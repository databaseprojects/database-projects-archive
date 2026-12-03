"""Shared weave-illustration template. One renderer for every rug.

Existing motif schematics stay on the schematic field. This slot is the
later weave drawing, and it is empty until that drawing is filled in.
"""

from templates.empty_slot import empty_slot, esc
from templates.schematic import render as render_schematic


def render(value):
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
