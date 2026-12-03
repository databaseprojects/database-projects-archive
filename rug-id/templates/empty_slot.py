"""One empty-slot renderer. Every gap in the guide uses it."""

from html import escape


def esc(value):
    return escape("" if value is None else str(value), quote=False)


def esc_attr(value):
    return escape("" if value is None else str(value), quote=True)


def empty_box(label, why):
    """The dashed box on its own. Figure captions carry the longer line."""
    why = why or "Not in the source."
    aria = f"Empty slot. {label}. {why}"
    return (
        f'<div class="rk-empty" role="img" aria-label="{esc_attr(aria)}">'
        f"<span>Empty slot</span><span>{esc(label)}</span></div>"
    )


def empty_slot(label, why):
    """The labelled gap: the box, the field name, and the reason it is empty."""
    why = why or "Not in the source."
    return empty_box(label, why) + f'<p class="rk-why">{esc(why)}</p>'
