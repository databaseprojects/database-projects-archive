"""Opening spread. Six checks, shared plates, and the longer notes under More."""

import json
from pathlib import Path

from templates.empty_slot import esc, esc_attr
from templates.plates import drawn, gap

ROOT = Path(__file__).resolve().parents[1]


def _column(column):
    parts = [
        f'<div class="rk-checkcol" id="{esc_attr(column["id"])}">',
        f'<h3 class="rk-kicker">{esc(column.get("label") or "")}</h3>',
    ]
    for item in column.get("plates") or []:
        parts.append(drawn(item))
    for item in column.get("gaps") or []:
        parts.append(gap(item.get("label") or "Drawing", item.get("why"), item.get("source")))
    parts.append("</div>")
    return "".join(parts)


def _nav(columns):
    links = []
    for column in columns:
        links.append(
            f'<a class="vsf-tag" href="#{esc_attr(column["id"])}">{esc(column.get("label") or "")}</a>'
        )
    return '<nav class="rk-jump rk-checks-nav" aria-label="Checks">' + "".join(links) + "</nav>"


def render(more_html):
    spec = json.loads((ROOT / "data" / "opening.json").read_text(encoding="utf-8"))
    columns = spec.get("columns") or []
    grid = '<div class="rk-spread-grid">' + "".join(_column(column) for column in columns) + "</div>"
    more = (
        '<details class="rk-more" id="pile-knot-weave">'
        "<summary>More</summary>"
        '<div class="rk-more-body">'
        '<h2 class="rk-kicker" id="pile-knot-weave-h">Pile, knot and weave</h2>'
        + (more_html or "")
        + "</div></details>"
    )
    return (
        '<section class="rk-sec rk-spread" id="checks" aria-labelledby="checks-h">'
        '<h2 class="rk-kicker" id="checks-h">Checks</h2>'
        f'<p class="rk-lead">{esc(spec.get("lead") or "")}</p>'
        + _nav(columns)
        + grid
        + more
        + "</section>"
    )
