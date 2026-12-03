"""One entry template. Shared fields are called from here, not copied per rug."""

from templates.checks import render_checks, render_runs
from templates.empty_slot import empty_slot, esc
from templates.registry import SHARED_FIELDS
from templates.schematic import render as render_schematic


def _note(label, text):
    if text is None or text == "":
        return ""
    body = render_runs(text) if not isinstance(text, str) else esc(text)
    return f'<p class="rk-note"><span class="rk-lab">{esc(label)}</span> {body}</p>'


def _shared(rug):
    cells = []
    for key, label, renderer in SHARED_FIELDS:
        cells.append(
            '<div class="rk-check">'
            f"<dt>{esc(label)}</dt>"
            f"<dd>{renderer(rug.get(key))}</dd>"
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
        if rug.get("schematic"):
            parts.append(render_schematic(rug["schematic"]))
        parts.append(render_checks(rug))
        parts.append(_note("Notable", rug.get("notable")))
        parts.append(_note("Red flags", rug.get("redFlags")))
        for extra in rug.get("extraNotes") or []:
            parts.append(_note(extra.get("label") or "", extra.get("text")))
    parts.append(_shared(rug))
    parts.append("</article>")
    return "".join(part for part in parts if part)
