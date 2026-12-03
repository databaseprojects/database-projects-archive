"""Instruction-book ink. Black line, white fill, hollow strands, stipple on the working yarn."""

import math
from html import escape


def esc(text):
    return escape("" if text is None else str(text), quote=False)


class Ink:
    def __init__(self):
        self.parts = []

    def raw(self, text):
        self.parts.append(text)

    def body(self):
        return "".join(self.parts)

    def path(self, d, sw=1.55, fill="none", stroke="#111", dash=None, cap="round", join="round"):
        extra = f' stroke-dasharray="{dash}"' if dash else ""
        self.raw(
            f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" '
            f'stroke-linecap="{cap}" stroke-linejoin="{join}"{extra}/>'
        )

    def line(self, x1, y1, x2, y2, sw=1.55, dash=None):
        extra = f' stroke-dasharray="{dash}"' if dash else ""
        self.raw(
            f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" '
            f'fill="none" stroke="#111" stroke-width="{sw}" stroke-linecap="round"{extra}/>'
        )

    def poly(self, pts, sw=1.55, fill="#fff"):
        if not pts:
            return
        d = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + " Z"
        self.path(d, sw=sw, fill=fill)

    def rect(self, x, y, w, h, sw=1.55, fill="#fff", rx=0):
        rad = f' rx="{rx}"' if rx else ""
        self.raw(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}"{rad} '
            f'fill="{fill}" stroke="#111" stroke-width="{sw}"/>'
        )

    def oval(self, cx, cy, rx, ry, sw=1.35, fill="#fff"):
        self.raw(
            f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" '
            f'fill="{fill}" stroke="#111" stroke-width="{sw}"/>'
        )

    def circle(self, cx, cy, r, sw=1.35, fill="#fff"):
        self.raw(
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{fill}" stroke="#111" stroke-width="{sw}"/>'
        )

    def text(self, x, y, label, size=11, anchor="start"):
        self.raw(
            f'<text x="{x:.1f}" y="{y:.1f}" fill="#111" text-anchor="{anchor}" '
            f'font-family="Arial, Helvetica, sans-serif" font-size="{size}" font-weight="700">'
            f"{esc(label)}</text>"
        )

    def warp(self, x, y, w, h):
        """A hollow warp or cord, square-ended so crossings can cover it."""
        self.rect(x, y, w, h, sw=1.45, fill="#fff", rx=1.2)

    def tube(self, d, width=7.2, stipple=None):
        """A hollow strand. stipple is a list of (x, y) dots along the working yarn."""
        self.path(d, sw=width, fill="none", stroke="#111", cap="butt")
        self.path(d, sw=width - 2.8, fill="none", stroke="#fff", cap="butt")
        for x, y in stipple or []:
            self.raw(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="0.85" fill="#111"/>')

    def tube_seg(self, x1, y1, x2, y2, width=7.2, stipple=True, gap=5.2):
        d = f"M{x1:.1f} {y1:.1f} L{x2:.1f} {y2:.1f}"
        dots = []
        if stipple:
            dist = math.hypot(x2 - x1, y2 - y1)
            n = max(int(dist / gap), 1)
            for i in range(n + 1):
                t = i / n
                dots.append((x1 + (x2 - x1) * t, y1 + (y2 - y1) * t))
        self.tube(d, width=width, stipple=dots)

    def cut(self, cx, cy, rot=0):
        """An open oval at a cut yarn end."""
        transform = f' transform="rotate({rot:.0f} {cx:.1f} {cy:.1f})"' if rot else ""
        self.raw(
            f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="4.2" ry="2.5" fill="#fff" '
            f'stroke="#111" stroke-width="1.25"{transform}/>'
        )

    def step(self, x, y, n):
        self.circle(x, y, 7.2, sw=1.25, fill="#fff")
        self.text(x, y + 3.2, str(n), size=10, anchor="middle")

    def arrow(self, x1, y1, x2, y2, sw=1.15):
        self.line(x1, y1, x2, y2, sw=sw)
        ang = math.atan2(y2 - y1, x2 - x1)
        length = 7
        spread = 0.45
        ax = x2 - length * math.cos(ang - spread)
        ay = y2 - length * math.sin(ang - spread)
        bx = x2 - length * math.cos(ang + spread)
        by = y2 - length * math.sin(ang + spread)
        self.path(f"M{x2:.1f} {y2:.1f} L{ax:.1f} {ay:.1f} L{bx:.1f} {by:.1f} Z", sw=1, fill="#111")

    def dots(self, pts, r=0.9):
        for x, y in pts:
            self.raw(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#111"/>')


def along(x1, y1, x2, y2, n):
    return [(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n) for i in range(n + 1)]
