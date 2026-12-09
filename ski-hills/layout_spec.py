"""Shared ski-hill layout constants.

Print white margin: **8 mm** on a 10×10 in trim (254 mm). The 8×8 sheet
is no longer a store size. 8 mm / 254 mm = 3.1496% (rounded). The website
frame uses this same share as padding on ``.sh-print``. The page shows
that margin only: no bleed and no trim lines.

Artwork (contours, runs, lifts, tree wash) is authored in the full
0 … FRAME viewBox. The print margin is applied as CSS padding on ``.sh-print``
(``PRINT_MARGIN_PCT`` of the sheet) so the whole sheet — map, caption, credit —
shrinks uniformly into the content box and nothing draws in the white rim.
Redraws (trees after a rotate, wash rebuilds, plan fits) must import these
constants instead of hard-coding a margin, and must **not** inset artwork by
the print margin in coordinates (that would double-inset with the CSS).

Plan-art pad (``PLAN_ART_PAD``) is different: when a plan view is rotated and
re-fitted, runs are placed in a ``PLAN_ART_PAD`` … FRAME−PLAN_ART_PAD box so
the drawing clears the card edge before ``fitArt`` / the print padding run.
Tree wash still samples out to the full frame (standing full-frame rule); the
CSS print margin keeps the white rim on every view.
"""

from __future__ import annotations

# --- Print white margin (shared by every hill view) ---------------------------
# 8 mm on a 10×10 trim. One rounded share: CSS --sh-print-border and
# SH_LAYOUT.PRINT_MARGIN_PCT must use PRINT_MARGIN_PCT and nothing else.
PRINT_MARGIN_MM = 8.0
PRINT_TRIM_MM = 254.0  # 10 in × 25.4. 8×8 dropped.
MM_PER_IN = 25.4

# 8 / 254 * 100 = 3.1496062992… → 3.1496
PRINT_MARGIN_PCT = round(PRINT_MARGIN_MM / PRINT_TRIM_MM * 100.0, 4)
PRINT_MARGIN_FRAC = PRINT_MARGIN_PCT / 100.0
PRINT_MARGIN_SVG = PRINT_MARGIN_FRAC * 1000.0  # same fraction on a 1000-unit frame

# On-screen frame is PRINT_MARGIN_PCT of the sheet, not a separate inch border.
# No bleed and no trim lines. Painted by --sh-print-border, not this inch value.
WEBSITE_BORDER_IN = PRINT_MARGIN_MM / MM_PER_IN

# --- Plan view frame ---------------------------------------------------------
FRAME = 1000.0
# Pad used when rotating/re-fitting plan runs into the square (apply.py / overlays).
PLAN_ART_PAD = 48.0
PLAN_ART_SIZE = FRAME - 2.0 * PLAN_ART_PAD  # 904
# JS fitArt() pad around the hill bounds inside the card / lightbox.
FIT_ART_PAD = 40.0


def widen_bounds(bounds, factor):
    """Grow an axis-aligned plan window around its centre.

    ``factor`` 1.10 is a 10% zoom-out: the same centre, 10% more terrain
    on each side. Values are rounded to 0.1 viewBox units, the same
    precision the hill index stores.
    """
    x0, y0, x1, y1 = (float(v) for v in bounds)
    cx = (x0 + x1) / 2.0
    cy = (y0 + y1) / 2.0
    w = (x1 - x0) * float(factor)
    h = (y1 - y0) * float(factor)
    return [
        round(cx - w / 2.0, 1),
        round(cy - h / 2.0, 1),
        round(cx + w / 2.0, 1),
        round(cy + h / 2.0, 1),
    ]

# Bird's-eye DEM fit gutter inside build-frontal / tree projection (not print).
FRONTAL_FIT_GUTTER = 4.0


def css_print_border() -> str:
    """CSS percentage string for ``--sh-print-border`` (enough digits to be exact)."""
    return f"{PRINT_MARGIN_PCT:.10f}".rstrip("0").rstrip(".") + "%"


def assert_print_margin_contract() -> None:
    """Sanity checks so a bad edit fails loudly in rebuilds."""
    assert PRINT_MARGIN_MM == 8.0
    assert PRINT_TRIM_MM == 254.0
    assert PRINT_MARGIN_PCT == 3.1496
    assert abs(PRINT_MARGIN_PCT - round(8.0 / 254.0 * 100.0, 4)) < 1e-9
    assert abs(PRINT_MARGIN_MM - (WEBSITE_BORDER_IN * MM_PER_IN)) < 1e-9
    assert abs(PLAN_ART_SIZE - 904.0) < 1e-9
