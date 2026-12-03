"""One entry template. Shared fields are called from here, not copied per rug."""

import json
from pathlib import Path

from templates.checks import render_checks, render_runs
from templates.empty_slot import empty_slot, esc
from templates.plates import drawn, gap
from templates.registry import SHARED_FIELDS
from templates.schematic import render as render_schematic
from templates.weave import render as render_weave

ROOT = Path(__file__).resolve().parents[1]


def _drawings(rug_id):
    path = ROOT / "data" / "drawings.json"
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8")).get(rug_id) or {}


def _motifs(rug):
    spec = _drawings(rug.get("id"))
    if not spec:
        if rug.get("schematic"):
            return render_schematic(rug["schematic"])
        return ""
    glyphs = "".join(drawn(item) for item in spec.get("motifs") or [])
    gaps = "".join(
        gap(item.get("label") or "", item.get("why"), item.get("source"))
        for item in spec.get("gaps") or []
    )
    return (
        f'<div class="rk-field" id="{esc(rug["id"])}-motifs">'
        '<h4 class="rk-kicker">Motifs</h4>'
        f'<div class="rk-glyphs">{glyphs}</div>'
        f'<div class="rk-gaps">{gaps}</div></div>'
    )


def _note(label, text):
    if text is None or text == "":
        return ""
    body = render_runs(text) if not isinstance(text, str) else esc(text)
    return f'<p class="rk-note"><span class="rk-lab">{esc(label)}</span> {body}</p>'


def _shared(rug):
    cells = []
    spec = _drawings(rug.get("id"))
    for key, label, renderer in SHARED_FIELDS:
        css = "rk-check"
        if key == "weaveIllustration" and (spec.get("structure") or spec.get("structureGaps")):
            css += " rk-weave-full"
            body = render_weave(rug.get(key), rug.get("id"))
        else:
            body = renderer(rug.get(key))
        cells.append(
            f'<div class="{css}">'
            f"<dt>{esc(label)}</dt>"
            f"<dd>{body}</dd>"
            "</div>"
        )
    return '<dl class="rk-checks rk-shared">' + "".join(cells) + "</dl>"


def render(rug):
    if rug.get("plate"):
        from templates.plate import render as render_plate

        return render_plate(rug)
    region = esc(rug.get("regionSlug") or "other")
    parts = [
        f'<article class="rk-type" id="{esc(rug["id"])}" data-region="{region}">',
        f'<h3 class="rk-type-name">{esc(rug.get("name") or "")}</h3>',
    ]
    if rug.get("emptyEntry"):
        why = rug.get("why") or "Not in the source."
        parts.append(empty_slot(rug.get("name") or "Entry", why))
    else:
        origin = rug.get("origin")
        if origin:
            body = render_runs(origin) if not isinstance(origin, str) else esc(origin)
            parts.append(f'<p class="rk-origin"><span class="rk-lab">Origin and era</span> {body}</p>')
        parts.append(_motifs(rug))
        parts.append(render_checks(rug))
        parts.append(_note("Notable", rug.get("notable")))
        parts.append(_note("Red flags", rug.get("redFlags")))
        for extra in rug.get("extraNotes") or []:
            parts.append(_note(extra.get("label") or "", extra.get("text")))
    parts.append(_shared(rug))
    parts.append("</article>")
    return "".join(part for part in parts if part)
