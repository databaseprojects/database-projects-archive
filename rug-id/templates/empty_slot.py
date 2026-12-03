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


def runs(value):
    """Plain text, or a list of strings and {href, text} links."""
    if isinstance(value, str):
        return esc(value)
    parts = []
    for run in value or []:
        if isinstance(run, str):
            parts.append(esc(run))
        elif isinstance(run, dict) and run.get("href"):
            parts.append(f'<a href="{esc_attr(run["href"])}">{esc(run.get("text") or "")}</a>')
    return "".join(parts)
