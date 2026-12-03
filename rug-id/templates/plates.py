"""Shared plates. A drawing is one symbol, referenced with <use>.

Gaps use the empty-slot renderer. A density grid is generated here from a
stated range. It is not a counted inch.
"""

import re
from pathlib import Path

from templates.empty_slot import empty_slot, esc, esc_attr

ROOT = Path(__file__).resolve().parents[1]
SPRITE = ROOT / "data" / "plates" / "sprite.svg"

_seq = 0
_fig = 0


def reset_figures():
    global _seq, _fig
    _seq = 0
    _fig = 0


def _next_fig():
    global _fig
    _fig += 1
    return _fig


def sprite_markup():
    raw = SPRITE.read_text(encoding="utf-8")
    start = raw.find("<defs>")
    end = raw.find("</defs>")
    if start < 0 or end < 0:
        raise SystemExit("plate sprite is missing <defs>")
    defs = raw[start : end + len("</defs>")]
    return (
        '<svg class="rk-sprite" aria-hidden="true" width="0" height="0" focusable="false">'
        + defs
        + "</svg>"
    )


def known_symbols():
    raw = SPRITE.read_text(encoding="utf-8")
    return set(re.findall(r'<symbol id="([^"]+)"', raw))


def _ids(prefix):
    global _seq
    _seq += 1
    safe = re.sub(r"[^a-z0-9]+", "", prefix.lower()) or "plate"
    return f"rkp-{safe}-t{_seq}", f"rkp-{safe}-d{_seq}"


def symbol(symbol_id, viewbox, title, desc):
    if symbol_id not in known_symbols():
        raise SystemExit(f"unknown plate symbol: {symbol_id}")
    title_id, desc_id = _ids(symbol_id)
    return (
        f'<svg class="rk-plate" viewBox="{esc_attr(viewbox)}" role="img" '
        f'aria-labelledby="{title_id} {desc_id}">'
        f'<title id="{title_id}">{esc(title)}</title>'
        f'<desc id="{desc_id}">{esc(desc)}</desc>'
        f'<use href="#{esc_attr(symbol_id)}"/>'
        "</svg>"
    )


def density_grid(title, desc):
    """A stand-in grid. The caption carries the cited range."""
    title_id, desc_id = _ids("density")
    dots = []
    for row in range(5):
        for col in range(7):
            dots.append(f'<circle cx="{16 + col * 18}" cy="{16 + row * 18}" r="1.7" fill="#111"/>')
    return (
        f'<svg class="rk-plate" viewBox="0 0 144 106" role="img" '
        f'aria-labelledby="{title_id} {desc_id}">'
        f'<title id="{title_id}">{esc(title)}</title>'
        f'<desc id="{desc_id}">{esc(desc)}</desc>'
        + "".join(dots)
        + "</svg>"
    )


def _sources(source):
    if not source:
        return ""
    items = source if isinstance(source, list) else [source]
    links = []
    for item in items:
        if isinstance(item, dict) and item.get("href"):
            links.append(
                f'<a href="{esc_attr(item["href"])}">{esc(item.get("title") or "Source")}</a>'
            )
    if not links:
        return ""
    return " " + "; ".join(links)


def figure(body, caption, marked=False, source=None):
    css = "rk-fig rk-marked" if marked else "rk-fig"
    mark = '<span class="rk-this">This rug</span>' if marked else ""
    text = esc(caption) if caption else ""
    src = _sources(source)
    num = f'<span class="rk-num">{_next_fig()}</span>'
    return f'<figure class="{css}">{body}<figcaption class="rk-cap">{num}{mark}{text}{src}</figcaption></figure>'


def drawn(item, marked=False):
    body = symbol(item["symbol"], item["viewBox"], item["title"], item["desc"])
    return figure(
        body,
        item.get("caption") or "",
        marked or item.get("marked"),
        item.get("source"),
    )


def gap(label, why, source=None):
    html = empty_slot(label, why)
    src = _sources(source)
    if src:
        html += f'<p class="rk-cap">{src.strip()}</p>'
    return html
