"""The six checks. The label for each one is the registry, not the rug."""

from templates.colours import render_chips
from templates.empty_slot import empty_slot, esc, esc_attr
from templates.registry import CHECK_FIELDS


def render_runs(runs):
    if runs is None:
        return ""
    if isinstance(runs, str):
        return esc(runs)
    parts = []
    for run in runs:
        if isinstance(run, str):
            parts.append(esc(run))
        elif isinstance(run, dict) and run.get("href"):
            href = esc_attr(run.get("href") or "")
            parts.append(f'<a href="{href}">{esc(run.get("text") or "")}</a>')
    return "".join(parts)


def render_flow(flow):
    parts = []
    for item in flow or []:
        if item.get("chips"):
            parts.append(render_chips(item["chips"]))
        elif item.get("placeholder"):
            placeholder = item["placeholder"]
            parts.append(empty_slot(placeholder.get("label") or "Drawing", placeholder.get("why")))
        elif "text" in item:
            parts.append(render_runs(item["text"]))
    return "".join(parts)


def render_value(value, label):
    """A check is null, an empty object with its own why, or text, chips and gaps."""
    if value is None:
        return empty_slot(label, "Not in the source.")
    if value.get("empty"):
        return empty_slot(label, value.get("why") or "Not in the source.")
    if value.get("flow"):
        return render_flow(value["flow"])
    parts = []
    if value.get("chips"):
        parts.append(render_chips(value["chips"]))
    if value.get("text"):
        parts.append(render_runs(value["text"]))
    for placeholder in value.get("placeholders") or []:
        parts.append(empty_slot(placeholder.get("label") or "Drawing", placeholder.get("why")))
    if not parts:
        return empty_slot(label, value.get("why") or "Not in the source.")
    return "".join(parts)


def render_checks(rug):
    cells = []
    for key, label in CHECK_FIELDS:
        cells.append(
            '<div class="rk-check">'
            f"<dt>{esc(label)}</dt>"
            f"<dd>{render_value(rug.get('checks', {}).get(key), label)}</dd>"
            "</div>"
        )
    return '<dl class="rk-checks">' + "".join(cells) + "</dl>"
