"""Page template. Groups and their indexes are built from the rug list."""

import json
from pathlib import Path

from templates.empty_slot import empty_box, esc, esc_attr
from templates.entry import render as render_entry
from templates.opening import render as render_opening
from templates.plates import reset_figures, sprite_markup

ROOT = Path(__file__).resolve().parents[1]


def _runs_html(value):
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    return value


def _figure(figure):
    style = f' style="{esc_attr(figure["style"])}"' if figure.get("style") else ""
    if figure.get("slot"):
        slot = figure["slot"]
        body = empty_box(slot.get("label") or "", slot.get("why"))
        caption = figure.get("caption") or ""
        return (
            f"<figure class=\"rk-fig\"{style}>{body}"
            f'<figcaption class="rk-cap">{esc(caption)}</figcaption></figure>'
        )
    svg = (ROOT / figure["svg"]).read_text(encoding="utf-8").strip()
    return (
        f"<figure class=\"rk-fig\"{style}>{svg}"
        f'<figcaption class="rk-cap">{esc(figure.get("caption") or "")}</figcaption></figure>'
    )


def _blocks(blocks):
    out = []
    for block in blocks or []:
        kind = block.get("type")
        if kind == "note":
            label = block.get("label")
            html = _runs_html(block.get("html") or "")
            if label:
                out.append(f'<p class="rk-note"><span class="rk-lab">{esc(label)}</span> {html}</p>')
            else:
                out.append(f'<p class="rk-note">{html}</p>')
        elif kind == "row":
            figures = "".join(_figure(figure) for figure in block.get("figures") or [])
            out.append(f'<div class="rk-row">{figures}</div>')
        elif kind == "figure":
            out.append(_figure(block["figure"]))
        elif kind == "glossary":
            cells = []
            for term in block.get("terms") or []:
                cells.append(f'<p class="rk-term">{esc(term.get("term") or "")}</p>')
                cells.append(f'<p class="rk-def">{esc(term.get("definition") or "")}</p>')
            out.append('<div class="rk-terms">' + "".join(cells) + "</div>")
    return "".join(out)


def _prose(blocks):
    kept = [block for block in blocks or [] if block.get("type") in ("note", "glossary")]
    return _blocks(kept)


def _section(section_id, heading_id, heading, body, extra_class=""):
    css = "rk-sec" + (f" {extra_class}" if extra_class else "")
    return (
        f'<section class="{css}" id="{esc_attr(section_id)}" aria-labelledby="{esc_attr(heading_id)}">'
        f'<h2 class="rk-kicker" id="{esc_attr(heading_id)}">{esc(heading)}</h2>'
        f"{body}</section>"
    )


def _group(group, rugs):
    items = "".join(
        f'<li><a href="#{esc_attr(rug["id"])}">{esc(rug.get("name") or "")}</a></li>'
        for rug in rugs
    )
    body = [f'<p class="rk-note">{esc(group.get("note") or "")}</p>', f'<ul class="rk-index">{items}</ul>']
    insert_after = group.get("insertAfter")
    partial = group.get("partial")
    partial_html = ""
    if partial:
        partial_html = (ROOT / partial).read_text(encoding="utf-8").strip()
    for rug in rugs:
        body.append(render_entry(rug))
        if insert_after and rug.get("id") == insert_after and partial_html:
            body.append(partial_html)
    return _section(group["id"], group["id"] + "-h", group.get("heading") or "", "".join(body), "rk-group")


def _traced_sources(page):
    """Object links used by the drawings, if the prose list does not already have them."""
    existing = "\n".join(item.get("html") or "" for item in page.get("sources") or [])
    seen = set()
    found = []

    def add(source):
        items = source if isinstance(source, list) else ([source] if source else [])
        for item in items:
            if not isinstance(item, dict):
                continue
            href = item.get("href") or ""
            if not href or href in existing or href in seen:
                continue
            seen.add(href)
            found.append(
                f'<li><a href="{esc_attr(href)}">{esc(item.get("title") or "Source")}</a>. '
                "Drawing traced for this page.</li>"
            )

    def walk(node):
        if isinstance(node, dict):
            if "source" in node:
                add(node["source"])
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    for path in (ROOT / "data" / "drawings.json", ROOT / "data" / "plates" / "baluch.json"):
        if path.exists():
            walk(json.loads(path.read_text(encoding="utf-8")))
    return found


def render(page, rugs):
    reset_figures()
    assets = page["assets"]
    by_group = {}
    for rug in rugs:
        by_group.setdefault(rug.get("group"), []).append(rug)
    main = [
        sprite_markup(),
        f'<h1 class="rk-name">{esc(page.get("heading") or "Rug ID")}</h1>',
        f'<p class="rk-lead">{esc(page.get("intro") or "")}</p>',
        page.get("jumpNav") or "",
    ]
    more = _prose((page.get("checks") or {}).get("blocks")) + _prose((page.get("pile") or {}).get("blocks"))
    main.append(render_opening(more))
    for group in page.get("groups") or []:
        main.append(_group(group, by_group.get(group["id"], [])))
    sources = []
    for item in page.get("sources") or []:
        sources.append(f'<li>{item.get("html") or ""}</li>')
    sources.extend(_traced_sources(page))
    main.append(
        _section("sources", "sources-h", "Sources", '<ol class="rk-sources">' + "".join(sources) + "</ol>")
    )
    return (
        "<!DOCTYPE html>\n"
        '<html lang="en">\n'
        "<head>\n"
        '  <meta charset="utf-8">\n'
        '  <meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '  <link rel="icon" href="../favicon.svg" type="image/svg+xml">\n'
        f'  <title>{esc(page.get("title") or "Rug ID — databaseprojects")}</title>\n'
        f'  <link rel="stylesheet" href="{esc_attr(assets["siteCss"])}">\n'
        f'  <link rel="stylesheet" href="{esc_attr(assets["rugCss"])}">\n'
        f'  <link rel="stylesheet" href="{esc_attr(assets["regionCss"])}">\n'
        "</head>\n"
        "<body>\n"
        '  <div class="sheet">\n'
        f'    {page["nav"]}\n'
        '    <main class="rk-page">\n'
        + "\n".join(main)
        + "\n    </main>\n"
        "  </div>\n"
        f'  <script src="{esc_attr(assets["rugJs"])}"></script>\n'
        f'  <script src="{esc_attr(assets["regionJs"])}"></script>\n'
        "</body>\n"
        "</html>\n"
    )
