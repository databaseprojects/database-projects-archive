"""Shared identifying-marks template. One renderer for every rug."""

from templates.empty_slot import empty_slot, esc, runs


def render(value):
    if value is None or value == "":
        return empty_slot("Identifying marks", "Not in the source.")
    if isinstance(value, (str, list)):
        return runs(value)
    text = (value or {}).get("text") if isinstance(value, dict) else ""
    if not text:
        why = (value or {}).get("why") if isinstance(value, dict) else None
        return empty_slot("Identifying marks", why or "Not in the source.")
    return runs(text)
