"""Colour chips. Swatch keys and labels stay in the data; the markup is here."""

from templates.empty_slot import esc, esc_attr


def render_chips(chips):
    if not chips:
        return ""
    items = []
    for chip in chips:
        swatch = esc_attr(chip.get("swatch") or "")
        label = esc(chip.get("label") or "")
        items.append(
            "<li><figure class=\"rk-swatch\">"
            f'<span class="rk-chip" data-swatch="{swatch}"></span>'
            f"<figcaption>{label}</figcaption></figure></li>"
        )
    return '<ul class="rk-chips">' + "".join(items) + "</ul>"
