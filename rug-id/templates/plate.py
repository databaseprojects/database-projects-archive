"""The Baluch plate. One composition. Other rugs keep the entry template."""

import json
from pathlib import Path

from templates.checks import render_checks, render_runs
from templates.colours import render_chips
from templates.empty_slot import esc, esc_attr
from templates.plates import density_grid, drawn, figure, gap
from templates.region_map import render_map

ROOT = Path(__file__).resolve().parents[1]


def _note(label, text):
    if text is None or text == "":
        return ""
    body = render_runs(text) if not isinstance(text, str) else esc(text)
    return f'<p class="rk-note"><span class="rk-lab">{esc(label)}</span> {body}</p>'


def _cell(cell_id, label, body):
    return (
        f'<div class="rk-plate-cell" id="{esc_attr(cell_id)}">'
        f'<h4 class="rk-kicker">{esc(label)}</h4>'
        f"{body}</div>"
    )


def _flags(items):
    if not items:
        return ""
    lis = "".join(f"<li>{esc(item)}</li>" for item in items)
    return (
        '<div class="rk-flagrow">'
        '<h4 class="rk-kicker">Red flags</h4>'
        f'<ul class="rk-flags">{lis}</ul>'
        '<p class="rk-cap">Named in the guide. No separate drawing.</p>'
        "</div>"
    )


def render(rug):
    spec = json.loads((ROOT / rug["plate"]).read_text(encoding="utf-8"))
    region = esc(rug.get("regionSlug") or "other")
    era = spec.get("era") or []
    era_html = ""
    if len(era) == 2:
        era_html = (
            '<p class="rk-era">'
            f"<span>{esc(era[0])}</span>"
            '<span class="rk-era-rule" aria-hidden="true"></span>'
            f"<span>{esc(era[1])}</span>"
            "</p>"
        )

    glyphs = "".join(drawn(item, marked=True) for item in spec.get("field") or [])
    field_gaps = "".join(
        gap(item.get("label") or "", item.get("why"), item.get("source"))
        for item in spec.get("fieldGaps") or []
    )
    field = (
        '<div class="rk-field" id="baluch-motifs">'
        '<h4 class="rk-kicker">Motifs</h4>'
        f'<div class="rk-glyphs">{glyphs}</div>'
        f'<div class="rk-gaps">{field_gaps}</div>'
        "</div>"
    )

    knot = drawn(spec["knot"], marked=True) + "".join(
        gap(item.get("label") or "", item.get("why"), item.get("source"))
        for item in spec.get("knotGaps") or []
    )
    pile = drawn(spec["pile"], marked=True) + "".join(
        gap(item.get("label") or "", item.get("why"), item.get("source"))
        for item in spec.get("pileGaps") or []
    )
    density = spec.get("density") or None
    density_html = ""
    if density:
        density_html = figure(
            density_grid(density.get("title") or "Knot density", density.get("desc") or ""),
            density.get("caption") or "",
            source=density.get("source"),
        )
    structure = (
        drawn(spec["structure"], marked=True)
        + density_html
        + "".join(
            gap(item.get("label") or "", item.get("why"), item.get("source"))
            for item in spec.get("structureGaps") or []
        )
    )
    colours = (
        render_chips((rug.get("checks") or {}).get("colours", {}).get("chips"))
        + f'<p class="rk-cap">{esc(spec.get("coloursCaption") or "")}</p>'
        + "".join(
            gap(item.get("label") or "", item.get("why"), item.get("source"))
            for item in spec.get("colourGaps") or []
        )
    )
    edges = drawn(spec["edge"], marked=True) + "".join(
        gap(item.get("label") or "", item.get("why"), item.get("source"))
        for item in spec.get("edgeGaps") or []
    )
    size = spec.get("sizeGap") or {}

    checks = (
        '<div class="rk-plate-checks">'
        + _cell("baluch-knot", "Knot", knot)
        + _cell("baluch-pile", "Pile", pile)
        + _cell("baluch-structure", "Structure", structure)
        + _cell("baluch-colours", "Colours", colours)
        + _cell("baluch-edges", "Edges", edges)
        + _cell(
            "baluch-size",
            "Size",
            gap(size.get("label") or "Size", size.get("why"), size.get("source")),
        )
        + "</div>"
    )

    map_caption = f'<p class="rk-cap">{esc(spec.get("mapCaption") or "")}</p>'
    timeline = ""
    if spec.get("timeline"):
        timeline = f'<div class="region-timeline" data-region="{esc_attr(spec["timeline"])}"></div>'
    region_block = (
        '<div class="rk-plate-region" id="baluch-region">'
        '<h4 class="rk-kicker">Region</h4>'
        '<div class="rk-map-row">'
        + render_map(rug.get("map"))
        + map_caption
        + "</div>"
        + timeline
        + "</div>"
    )

    more_parts = [
        render_checks(rug),
        _note("Notable", rug.get("notable")),
        _note("Red flags", rug.get("redFlags")),
    ]
    for extra in rug.get("extraNotes") or []:
        more_parts.append(_note(extra.get("label") or "", extra.get("text")))
    origin = rug.get("origin")
    if origin:
        body = render_runs(origin) if not isinstance(origin, str) else esc(origin)
        more_parts.insert(0, f'<p class="rk-note"><span class="rk-lab">Origin and era</span> {body}</p>')
    more = (
        '<details class="rk-more"><summary>More</summary>'
        '<div class="rk-more-body">' + "".join(more_parts) + "</div></details>"
    )

    marks = f'<p class="rk-cap rk-marks" id="baluch-marks">{esc(spec.get("marks") or "")}</p>'

    return (
        f'<article class="rk-type rk-plate-entry" id="{esc_attr(rug["id"])}" data-region="{region}">'
        f'<h3 class="rk-type-name">{esc(rug.get("name") or "")}</h3>'
        + era_html
        + f'<p class="rk-cap">{esc(spec.get("place") or "")}</p>'
        + field
        + checks
        + marks
        + _flags(spec.get("flags"))
        + region_block
        + more
        + "</article>"
    )
