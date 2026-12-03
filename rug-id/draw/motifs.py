"""Motif symbols traced from named carpets. Line art only. No invented ornament."""

import math

from draw.ink import Ink


def _sym(sid, vb, draw):
    ink = Ink()
    draw(ink)
    return sid, vb, ink.body()


def diamond(ink, cx, cy, rx, ry, inner=0.0):
    ink.poly([(cx, cy - ry), (cx + rx, cy), (cx, cy + ry), (cx - rx, cy)])
    if inner:
        diamond(ink, cx, cy, rx * inner, ry * inner, 0)


def star8(ink, cx, cy, r, ratio=0.42):
    pts = []
    for i in range(16):
        ang = -math.pi / 2 + i * math.pi / 8
        rad = r if i % 2 == 0 else r * ratio
        pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    ink.poly(pts)


def octagon(ink, cx, cy, r):
    pts = []
    for i in range(8):
        ang = math.pi / 8 + i * math.pi / 4
        pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    ink.poly(pts)


def rosette(ink, cx, cy, r):
    ink.circle(cx, cy, r * 0.28, sw=1.3)
    for i in range(8):
        ang = i * math.pi / 4
        x2 = cx + r * math.cos(ang)
        y2 = cy + r * math.sin(ang)
        ink.line(cx + r * 0.28 * math.cos(ang), cy + r * 0.28 * math.sin(ang), x2, y2, sw=1.3)


def horn(ink, x, y, flip=1):
    ink.path(
        f"M{x:.0f} {y:.0f} C{x + 18*flip:.0f} {y - 6:.0f} {x + 22*flip:.0f} {y + 16:.0f} {x + 6*flip:.0f} {y + 22:.0f}",
        sw=1.5,
        fill="none",
    )


def boteh(ink, cx, cy, s=1):
    ink.path(
        f"M{cx} {cy + 46*s:.0f} "
        f"C{cx - 28*s:.0f} {cy + 36*s:.0f} {cx - 34*s:.0f} {cy + 4*s:.0f} {cx - 8*s:.0f} {cy - 28*s:.0f} "
        f"C{cx + 2*s:.0f} {cy - 44*s:.0f} {cx + 16*s:.0f} {cy - 36*s:.0f} {cx + 8*s:.0f} {cy - 16*s:.0f} "
        f"C{cx + 28*s:.0f} {cy - 8*s:.0f} {cx + 30*s:.0f} {cy + 28*s:.0f} {cx} {cy + 46*s:.0f} Z",
        sw=1.55,
        fill="#fff",
    )


def animal(ink, x, y, horns=False, down=False, hump=False):
    ink.poly([(x, y), (x + 34, y), (x + 34, y + 12), (x, y + 12)])
    for dx in (3, 11, 21, 29):
        ink.line(x + dx, y + 12, x + dx, y + 26, sw=1.4)
    if down:
        ink.poly([(x + 34, y + 2), (x + 50, y + 14), (x + 34, y + 12)])
    else:
        ink.poly([(x + 34, y - 8), (x + 48, y - 8), (x + 50, y + 2), (x + 34, y + 4)])
        ink.line(x + 34, y, x + 34, y - 2, sw=1.3)
        if horns:
            ink.line(x + 38, y - 8, x + 34, y - 20, sw=1.4)
            ink.line(x + 44, y - 8, x + 48, y - 18, sw=1.4)
    if hump:
        ink.path(f"M{x + 6:.0f} {y:.0f} Q{x + 16:.0f} {y - 14:.0f} {x + 26:.0f} {y:.0f}", sw=1.45, fill="none")


# --- Turkmen -----------------------------------------------------------------

def tekke_gul(ink):
    # Quartered gul with a bar on each cardinal side. V&A T.69-1923.
    ink.poly([
        (70, 18), (110, 18), (128, 36), (128, 58), (146, 70), (146, 100),
        (128, 112), (128, 134), (110, 152), (70, 152), (52, 134), (52, 112),
        (34, 100), (34, 70), (52, 58), (52, 36),
    ])
    ink.line(90, 40, 90, 132, sw=1.3)
    ink.line(52, 86, 128, 86, sw=1.3)
    horn(ink, 70, 52, 1)
    horn(ink, 110, 52, -1)
    horn(ink, 70, 96, 1)
    horn(ink, 110, 96, -1)
    diamond(ink, 90, 86, 8, 10)


def tekke_minor(ink):
    diamond(ink, 90, 80, 36, 48)
    star8(ink, 90, 80, 18, 0.45)
    ink.line(90, 36, 90, 56, sw=1.3)
    ink.line(90, 104, 90, 124, sw=1.3)


def tekke_octagon(ink):
    # Repeating border unit: a cross with a hook on each arm, inside an octagon.
    for cx in (50, 130):
        octagon(ink, cx, 60, 36)
        ink.line(cx - 18, 60, cx + 18, 60, sw=1.6)
        ink.line(cx, 42, cx, 78, sw=1.6)
        ink.path(f"M{cx-18} 60 L{cx-18} 48 L{cx-8} 48", sw=1.45, fill="none")
        ink.path(f"M{cx+18} 60 L{cx+18} 48 L{cx+8} 48", sw=1.45, fill="none")
        ink.path(f"M{cx-18} 60 L{cx-18} 72 L{cx-8} 72", sw=1.45, fill="none")
        ink.path(f"M{cx+18} 60 L{cx+18} 72 L{cx+8} 72", sw=1.45, fill="none")


def tekke_horn(ink):
    # Reciprocal pairs: each horn curls back toward the next.
    for x in (28, 108):
        ink.path(
            f"M{x} 36 C{x+28} 36 {x+32} 70 {x+12} 78 C{x-4} 84 {x+4} 58 {x+16} 52",
            sw=1.6,
            fill="none",
        )
        ink.path(
            f"M{x+52} 96 C{x+24} 96 {x+20} 62 {x+40} 54 C{x+56} 48 {x+48} 74 {x+36} 80",
            sw=1.6,
            fill="none",
        )
        ink.circle(x + 26, 66, 3.2, sw=1.2)


def tekke_elem(ink):
    for cx in (40, 90, 140):
        ink.poly([
            (cx - 16, 40), (cx - 8, 28), (cx + 8, 28), (cx + 16, 40),
            (cx + 16, 78), (cx + 8, 92), (cx - 8, 92), (cx - 16, 78),
        ])
        diamond(ink, cx, 60, 8, 12)


def yomut_niche(ink):
    ink.rect(28, 18, 124, 140, sw=1.45, fill="none")
    ink.path("M44 120 V78 L62 58 H78 L90 40 L102 58 H118 L136 78 V120", sw=1.55, fill="none")
    rosette(ink, 90, 34, 8)


def yomut_spandrel(ink):
    ink.path("M20 130 L90 20 L160 130", sw=1.4, fill="none")
    ink.path("M48 90 C60 70 70 78 78 96", sw=1.4, fill="none")
    ink.path("M132 90 C120 70 110 78 102 96", sw=1.4, fill="none")
    rosette(ink, 90, 78, 10)


def yomut_boteh(ink):
    boteh(ink, 70, 78)
    diamond(ink, 68, 86, 8, 12)
    ink.line(62, 70, 78, 78, sw=1.2)
    ink.line(60, 96, 76, 88, sw=1.2)


def yomut_chequer(ink):
    for r in range(4):
        for c in range(4):
            x, y = 36 + c * 28, 28 + r * 28
            ink.rect(x, y, 28, 28, sw=1.3, fill="#fff")
            if (r + c) % 2 == 0:
                ink.dots([(x + 6 + dx, y + 6 + dy) for dx in (0, 8, 16) for dy in (0, 8, 16)], r=1.1)


def ersari_palmette(ink):
    diamond(ink, 100, 80, 28, 40)
    rosette(ink, 100, 80, 14)
    ink.path("M72 80 C50 60 48 100 70 104", sw=1.45, fill="none")
    ink.path("M128 80 C150 60 152 100 130 104", sw=1.45, fill="none")
    ink.path("M100 40 C90 20 110 18 100 36", sw=1.3, fill="none")


def ersari_rosette(ink):
    rosette(ink, 100, 78, 22)
    ink.path("M78 60 C60 40 48 70 70 78", sw=1.4, fill="none")
    ink.path("M122 60 C140 40 152 70 130 78", sw=1.4, fill="none")
    ink.path("M78 98 C58 112 70 130 86 112", sw=1.4, fill="none")
    ink.path("M122 98 C142 112 130 130 114 112", sw=1.4, fill="none")
    rosette(ink, 46, 78, 10)
    rosette(ink, 154, 78, 10)


def ersari_border(ink):
    rosette(ink, 50, 60, 18)
    ink.line(78, 40, 98, 60, sw=1.5)
    ink.line(78, 80, 98, 60, sw=1.5)
    ink.line(118, 40, 98, 60, sw=1.5)
    ink.line(118, 80, 98, 60, sw=1.5)
    rosette(ink, 150, 60, 18)


def ersari_lozenge(ink):
    for cx in (50, 120):
        diamond(ink, cx, 60, 22, 30)
        rosette(ink, cx, 60, 8)


def ensi_quarters(ink):
    ink.rect(16, 16, 168, 120, sw=1.4, fill="none")
    ink.rect(28, 28, 64, 48, sw=1.3)
    ink.rect(108, 28, 64, 48, sw=1.3)
    ink.rect(28, 88, 64, 36, sw=1.3)
    ink.rect(108, 88, 64, 36, sw=1.3)
    ink.rect(92, 16, 16, 120, sw=1.3, fill="#fff")
    ink.rect(16, 74, 168, 12, sw=1.3, fill="#fff")


def ensi_polygon(ink):
    ink.poly([(40, 30), (70, 30), (84, 48), (84, 78), (70, 96), (40, 96), (26, 78), (26, 48)])
    ink.poly([(48, 48), (64, 48), (64, 78), (48, 78)])
    ink.line(56, 48, 56, 36, sw=1.3)
    ink.line(50, 36, 62, 36, sw=1.3)
    ink.poly([(120, 40), (150, 40), (160, 70), (140, 96), (110, 80)])


def ensi_chevron(ink):
    x = 16
    while x < 180:
        ink.path(f"M{x} 80 L{x+16} 36 L{x+32} 80 L{x+16} 70 Z", sw=1.35, fill="#fff")
        x += 32


def ensi_meander(ink):
    ink.path(
        "M16 70 H40 V40 H70 V90 H100 V40 H130 V90 H160 V50 H184",
        sw=1.6,
        fill="none",
    )


def heriz_medallion(ink):
    star8(ink, 100, 78, 28, 0.55)
    ink.path(
        "M100 18 C130 18 150 40 158 70 C176 78 186 100 158 112 "
        "C150 140 124 156 100 156 C76 156 50 140 42 112 "
        "C14 100 24 78 42 70 C50 40 70 18 100 18 Z",
        sw=1.5,
        fill="none",
    )
    ink.path("M100 156 L100 168 L92 162 L108 162 Z", sw=1.3, fill="#fff")


def heriz_blossom(ink):
    ink.line(100, 150, 100, 40, sw=1.6)
    rosette(ink, 100, 36, 16)
    rosette(ink, 70, 80, 12)
    rosette(ink, 132, 96, 12)
    ink.path("M100 80 C80 70 74 88 70 80", sw=1.3, fill="none")
    ink.path("M100 100 C120 90 128 104 132 96", sw=1.3, fill="none")


def heriz_meander(ink):
    ink.path("M16 80 C40 40 70 120 100 70 C130 20 160 110 190 60", sw=1.55, fill="none")
    rosette(ink, 70, 78, 10)
    ink.path("M120 70 L136 50 L128 72 Z", sw=1.3, fill="#fff")


def senneh_boteh(ink):
    boteh(ink, 40, 40, 0.55)
    boteh(ink, 90, 78, 0.55)
    # second row reversed by drawing the tip downward
    ink.path(
        "M150 40 C122 50 116 82 142 114 C152 130 166 122 158 102 "
        "C178 110 180 74 150 40 Z",
        sw=1.45,
        fill="#fff",
    )
    boteh(ink, 40, 100, 0.45)


def senneh_diagonal(ink):
    x = -20
    while x < 200:
        ink.path(f"M{x} 150 L{x+28} 16 L{x+40} 16 L{x+12} 150 Z", sw=1.3, fill="#fff")
        x += 36


def qashqai_niche(ink):
    ink.poly([
        (100, 18), (130, 36), (124, 48), (148, 66), (140, 80), (160, 100),
        (140, 120), (148, 134), (124, 150), (130, 162), (100, 168),
        (70, 162), (76, 150), (52, 134), (60, 120), (40, 100),
        (60, 80), (52, 66), (76, 48), (70, 36),
    ])


def qashqai_boteh(ink):
    boteh(ink, 90, 80, 1.05)
    ink.path("M78 42 L90 22 L102 42", sw=1.4, fill="none")
    ink.line(84, 28, 90, 18, sw=1.2)
    ink.line(96, 28, 90, 18, sw=1.2)
    diamond(ink, 88, 88, 8, 12)


def qashqai_bird(ink):
    ink.poly([(40, 80), (78, 70), (90, 84), (70, 96), (40, 92)])
    ink.poly([(78, 68), (96, 60), (100, 74), (84, 78)])
    ink.line(92, 60, 86, 42, sw=1.4)
    ink.line(96, 60, 102, 40, sw=1.4)
    ink.line(88, 60, 80, 46, sw=1.4)
    ink.path("M70 90 C90 110 120 100 150 70", sw=1.5, fill="none")
    ink.path("M80 94 C100 120 130 112 156 86", sw=1.4, fill="none")
    ink.path("M76 98 C96 128 128 124 154 100", sw=1.4, fill="none")
    ink.circle(118, 96, 3.5, sw=1.2)
    ink.circle(132, 88, 3.5, sw=1.2)


def qashqai_lattice(ink):
    for i in range(4):
        for j in range(3):
            x, y = 24 + i * 42, 24 + j * 46
            ink.line(x, y, x + 34, y + 36, sw=1.35)
            ink.line(x + 34, y, x, y + 36, sw=1.35)


def gabbeh_horns(ink):
    animal(ink, 24, 70, horns=True)
    animal(ink, 150, 70, horns=True)
    # second animal faces left: draw and rely on horns; flip by a mirrored second call
    # The right animal's head is on the right. Mirror it by drawing head to the left.
    # Simpler: the pair face each other if the right one is drawn from the other end.
    # Redraw the right beast facing left.
    # (The first call already placed a right-facing animal at x=150. Cover by drawing
    # the facing pair only.)
    pass


def gabbeh_pair(ink):
    animal(ink, 16, 78, horns=True)
    # Left-facing partner.
    x, y = 150, 78
    ink.poly([(x, y), (x - 34, y), (x - 34, y + 12), (x, y + 12)])
    for dx in (3, 11, 21, 29):
        ink.line(x - dx, y + 12, x - dx, y + 26, sw=1.4)
    ink.poly([(x - 34, y - 8), (x - 48, y - 8), (x - 50, y + 2), (x - 34, y + 4)])
    ink.line(x - 38, y - 8, x - 34, y - 20, sw=1.4)
    ink.line(x - 44, y - 8, x - 48, y - 18, sw=1.4)


def gabbeh_graze(ink):
    animal(ink, 50, 80, down=True)


def gabbeh_camel(ink):
    animal(ink, 20, 80, hump=True)
    animal(ink, 100, 80, hump=True)


def gabbeh_rosette(ink):
    rosette(ink, 90, 80, 28)
    ink.circle(90, 80, 8, sw=1.3)


def gabbeh_tally(ink):
    ink.line(90, 30, 90, 130, sw=1.7)
    for y in (48, 68, 88, 108):
        ink.line(70, y, 110, y, sw=1.6)


def baluch_beast(ink):
    diamond(ink, 100, 88, 70, 62)
    for x1, x2, y1, y2 in ((62, 40, 110, 156), (78, 62, 118, 160), (122, 140, 118, 160), (138, 162, 110, 156)):
        ink.line(x1, y1, x2, y2, sw=1.5)
    for i, cx in enumerate((70, 90, 110, 130)):
        diamond(ink, cx, 92, 8, 12)
    ink.line(100, 78, 100, 40, sw=1.5)
    ink.line(100, 58, 82, 70, sw=1.3)
    ink.line(100, 50, 118, 64, sw=1.3)
    ink.line(100, 42, 88, 32, sw=1.3)
    ink.line(100, 38, 114, 28, sw=1.3)


def baluch_star(ink):
    ink.poly([
        (100, 16), (130, 28), (150, 58), (142, 96), (150, 124),
        (120, 154), (80, 154), (50, 124), (58, 96), (50, 58), (70, 28),
    ])
    star8(ink, 100, 90, 26, 0.4)
    for cx, cy in ((78, 70), (122, 70), (78, 112), (122, 112)):
        octagon(ink, cx, cy, 8)


def baluch_lattice(ink):
    for r in range(3):
        for c in range(3):
            cx, cy = 40 + c * 56, 36 + r * 50
            if (r + c) % 2 == 0:
                octagon(ink, cx, cy, 16)
                ink.circle(cx, cy, 4, sw=1.2)
            else:
                rosette(ink, cx, cy, 12)
            diamond(ink, cx + 28, cy + 24, 5, 6)


def baluch_hook(ink):
    diamond(ink, 90, 80, 36, 48)
    ink.line(54, 64, 40, 50, sw=1.4)
    ink.line(54, 96, 40, 110, sw=1.4)
    ink.line(126, 64, 140, 50, sw=1.4)
    ink.line(126, 96, 140, 110, sw=1.4)
    rosette(ink, 90, 80, 14)
    ink.path("M70 40 C60 20 40 36 58 48", sw=1.35, fill="none")
    ink.path("M110 40 C120 20 140 36 122 48", sw=1.35, fill="none")


def baluch_x(ink):
    ink.line(40, 30, 100, 90, sw=1.7)
    ink.line(100, 30, 40, 90, sw=1.7)
    ink.line(40, 30, 28, 22, sw=1.4)
    ink.line(40, 30, 32, 44, sw=1.4)
    ink.line(100, 30, 112, 22, sw=1.4)
    ink.line(100, 30, 108, 44, sw=1.4)
    ink.line(40, 90, 28, 98, sw=1.4)
    ink.line(100, 90, 112, 98, sw=1.4)


def kazak_lozenge(ink):
    diamond(ink, 100, 84, 48, 62)
    ink.line(52, 70, 36, 56, sw=1.5)
    ink.line(52, 98, 36, 114, sw=1.5)
    ink.line(148, 70, 164, 56, sw=1.5)
    ink.line(148, 98, 164, 114, sw=1.5)
    ink.line(100, 22, 100, 8, sw=1.4)
    ink.line(88, 16, 100, 8, sw=1.3)
    ink.line(112, 16, 100, 8, sw=1.3)
    diamond(ink, 100, 84, 28, 36)
    diamond(ink, 100, 84, 12, 16)
    ink.line(100, 68, 100, 100, sw=1.2)
    ink.line(86, 84, 114, 84, sw=1.2)


def kazak_niche(ink):
    ink.path(
        "M30 140 H170 V70 H150 V48 H130 V36 H70 V48 H50 V70 H30 Z",
        sw=1.55,
        fill="#fff",
    )
    diamond(ink, 100, 96, 22, 28)


def kazak_memling(ink):
    octagon(ink, 100, 84, 58)
    diamond(ink, 100, 84, 24, 34)
    horn(ink, 78, 60, -1)
    horn(ink, 122, 60, 1)
    ink.line(100, 26, 100, 50, sw=1.3)
    ink.line(100, 118, 100, 142, sw=1.3)


def kazak_crab(ink):
    for cx in (40, 110):
        ink.poly([(cx, 80), (cx + 28, 40), (cx + 56, 80), (cx + 28, 70)])
        ink.poly([(cx, 90), (cx + 28, 130), (cx + 56, 90), (cx + 28, 100)])


def kazak_sun(ink):
    ink.circle(100, 84, 22, sw=1.5)
    for i in range(12):
        ang = i * math.pi / 6
        ink.line(
            100 + 22 * math.cos(ang),
            84 + 22 * math.sin(ang),
            100 + 48 * math.cos(ang),
            84 + 48 * math.sin(ang),
            sw=1.4,
        )
    ink.line(100, 64, 100, 104, sw=1.3)
    ink.line(80, 84, 120, 84, sw=1.3)
    ink.path("M100 36 L108 18 L92 18 Z", sw=1.3, fill="#fff")
    ink.path("M100 132 L108 150 L92 150 Z", sw=1.3, fill="#fff")


def shirvan_lozenge(ink):
    ink.poly([
        (100, 16), (124, 32), (140, 56), (140, 100), (124, 124),
        (100, 148), (76, 124), (60, 100), (60, 56), (76, 32),
    ])
    octagon(ink, 100, 82, 22)
    ink.line(100, 60, 100, 36, sw=1.3)
    ink.line(82, 82, 64, 70, sw=1.3)
    ink.line(118, 82, 136, 70, sw=1.3)
    rosette(ink, 100, 40, 6)
    rosette(ink, 70, 100, 6)
    rosette(ink, 130, 100, 6)


def shirvan_s(ink):
    ink.path("M30 40 C70 40 70 110 110 110 C150 110 150 40 180 40", sw=1.7, fill="none")
    ink.line(30, 40, 18, 28, sw=1.4)
    ink.line(30, 40, 22, 54, sw=1.4)
    ink.line(180, 40, 192, 28, sw=1.4)
    ink.line(180, 40, 188, 54, sw=1.4)


def shirvan_cross(ink):
    for cx in (50, 120):
        ink.rect(cx - 16, 50, 32, 32, sw=1.4)
        ink.rect(cx - 6, 34, 12, 16, sw=1.3)
        ink.rect(cx - 6, 82, 12, 16, sw=1.3)
        ink.rect(cx - 32, 60, 16, 12, sw=1.3)
        ink.rect(cx + 16, 60, 16, 12, sw=1.3)


def karabagh_diamond(ink):
    ink.poly([
        (100, 12), (118, 28), (112, 40), (132, 56), (124, 72), (148, 90),
        (124, 108), (132, 124), (112, 140), (118, 152), (100, 166),
        (82, 152), (88, 140), (68, 124), (76, 108), (52, 90),
        (76, 72), (68, 56), (88, 40), (82, 28),
    ])
    ink.path("M100 166 L100 178 M92 172 L108 172", sw=1.4, fill="none")
    diamond(ink, 100, 90, 16, 22)


def karabagh_boteh(ink):
    boteh(ink, 60, 80, 0.8)
    boteh(ink, 130, 80, 0.8)
    ink.path("M90 120 C100 100 110 140 100 150", sw=1.3, fill="none")


def lezghi_star(ink):
    ink.poly([
        (100, 8), (118, 28), (148, 28), (156, 56), (186, 70), (168, 96),
        (186, 122), (156, 136), (148, 164), (118, 164), (100, 184),
        (82, 164), (52, 164), (44, 136), (14, 122), (32, 96),
        (14, 70), (44, 56), (52, 28), (82, 28),
    ])
    diamond(ink, 100, 96, 22, 28)
    ink.line(100, 72, 100, 120, sw=1.3)
    ink.line(80, 96, 120, 96, sw=1.3)
    ink.line(86, 82, 78, 74, sw=1.2)
    ink.line(114, 82, 122, 74, sw=1.2)


def lezghi_cross(ink):
    ink.rect(78, 16, 44, 150, sw=1.4, fill="#fff")
    ink.rect(16, 70, 168, 40, sw=1.4, fill="#fff")
    for cx, cy in ((100, 40), (100, 90), (100, 140), (50, 90), (150, 90)):
        rosette(ink, cx, cy, 10)


def konya_star(ink):
    for r in range(3):
        for c in range(3):
            star8(ink, 36 + c * 58 + (18 if r % 2 else 0), 32 + r * 50, 16, 0.5)
            ink.circle(36 + c * 58 + 28, 32 + r * 50 + 24, 1.6, sw=0.8, fill="#111")


def konya_border(ink):
    for cx in (30, 70, 110, 150):
        star8(ink, cx, 40, 16, 0.5)
    ink.line(16, 78, 184, 78, sw=1.3)
    x = 24
    while x < 180:
        ink.circle(x, 96, 2.2, sw=1, fill="#111")
        x += 14


def oushak_medallion(ink):
    ink.path(
        "M100 16 C140 20 168 48 172 90 C168 128 136 156 100 160 "
        "C64 156 32 128 28 90 C32 48 60 20 100 16 Z",
        sw=1.55,
        fill="#fff",
    )
    ink.path(
        "M100 40 C124 44 142 64 144 90 C142 116 122 136 100 138 "
        "C78 136 58 116 56 90 C58 64 76 44 100 40 Z",
        sw=1.3,
        fill="none",
    )
    ink.path("M100 40 C90 70 110 110 100 138", sw=1.25, fill="none")
    ink.path("M56 90 C80 80 120 100 144 90", sw=1.25, fill="none")


def oushak_rosette(ink):
    ink.path(
        "M20 90 C20 40 80 20 100 90 C80 150 20 140 20 90 Z",
        sw=1.55,
        fill="#fff",
    )
    rosette(ink, 62, 90, 18)


def oushak_star(ink):
    # Pendant diamond on the carpet the museum calls a Star Ushak, T.274-1910.
    diamond(ink, 100, 84, 42, 58)
    ink.path("M58 70 H36 V98 H58", sw=1.45, fill="none")
    ink.path("M142 70 H164 V98 H142", sw=1.45, fill="none")
    ink.path("M86 30 H114 V16 H86 Z", sw=1.35, fill="#fff")
    ink.path("M86 138 H114 V154 H86 Z", sw=1.35, fill="#fff")
    diamond(ink, 100, 84, 16, 22)
    ink.line(100, 66, 100, 102, sw=1.2)
    ink.line(84, 84, 116, 84, sw=1.2)


def hereke_arabesque(ink):
    for cy in (40, 90, 140):
        ink.path(
            f"M20 {cy} C40 {cy-18} 60 {cy+18} 80 {cy} C100 {cy-18} 120 {cy+18} 140 {cy} C160 {cy-18} 180 {cy+18} 190 {cy}",
            sw=1.45,
            fill="none",
        )
    rosette(ink, 50, 70, 6)
    rosette(ink, 120, 110, 6)


def hereke_palmette(ink):
    ink.path("M16 90 C50 40 80 130 120 70 C150 30 180 110 196 80", sw=1.5, fill="none")
    ink.path("M70 78 C60 50 90 40 96 68", sw=1.4, fill="#fff")
    ink.path("M130 64 C140 36 168 48 156 74", sw=1.4, fill="#fff")
    rosette(ink, 100, 96, 8)


def mamluk_medallion(ink):
    octagon(ink, 100, 84, 62)
    ink.path(
        "M100 28 C124 36 140 58 140 84 C140 110 124 132 100 140 "
        "C76 132 60 110 60 84 C60 58 76 36 100 28 Z",
        sw=1.4,
        fill="none",
    )
    star8(ink, 100, 84, 24, 0.38)


def mamluk_papyrus(ink):
    ink.line(100, 140, 100, 70, sw=1.6)
    ink.path("M100 70 C80 40 60 30 50 24", sw=1.45, fill="none")
    ink.path("M100 70 C90 36 100 20 100 16", sw=1.45, fill="none")
    ink.path("M100 70 C120 40 140 30 150 24", sw=1.45, fill="none")
    ink.path("M100 90 C70 80 60 100 48 96", sw=1.3, fill="none")
    ink.path("M100 90 C130 80 140 100 152 96", sw=1.3, fill="none")


def mamluk_cartouche(ink):
    ink.path(
        "M40 70 C40 40 70 28 100 28 C130 28 160 40 160 70 "
        "C160 100 130 112 100 112 C70 112 40 100 40 70 Z",
        sw=1.5,
        fill="#fff",
    )
    octagon(ink, 100, 70, 16)
    ink.circle(36, 70, 14, sw=1.4)
    ink.circle(164, 70, 14, sw=1.4)


def khotan_cluster(ink):
    rosette(ink, 100, 80, 16)
    for ang in (0, 72, 144, 216, 288):
        rad = math.radians(ang - 90)
        rosette(ink, 100 + 36 * math.cos(rad), 80 + 36 * math.sin(rad), 10)


def khotan_sprig(ink):
    ink.line(40, 120, 120, 40, sw=1.5)
    rosette(ink, 120, 36, 12)
    rosette(ink, 78, 70, 10)
    rosette(ink, 96, 100, 10)
    ink.path("M78 70 C60 60 58 80 72 84", sw=1.25, fill="none")


def khotan_wave(ink):
    ink.path(
        "M16 80 C36 40 56 40 76 80 C96 120 116 120 136 80 C156 40 176 40 196 80",
        sw=1.6,
        fill="none",
    )
    ink.path(
        "M16 98 C36 58 56 58 76 98 C96 138 116 138 136 98 C156 58 176 58 196 98",
        sw=1.25,
        fill="none",
    )


def kilim_stem(ink):
    ink.line(50, 156, 50, 20, sw=1.6)
    ink.line(110, 156, 110, 20, sw=1.6)
    for y in (40, 70, 100, 130):
        ink.path(f"M50 {y} C36 {y-12} 30 {y+8} 40 {y+6}", sw=1.3, fill="none")
        ink.path(f"M110 {y} C124 {y-12} 130 {y+8} 120 {y+6}", sw=1.3, fill="none")
        rosette(ink, 50, y - 16, 6)
        rosette(ink, 110, y - 16, 6)


def kilim_figure(ink):
    ink.circle(70, 36, 10, sw=1.4)
    ink.line(70, 46, 70, 90, sw=1.6)
    ink.line(70, 58, 48, 78, sw=1.45)
    ink.line(70, 58, 92, 74, sw=1.45)
    ink.line(70, 90, 52, 122, sw=1.45)
    ink.line(70, 90, 90, 122, sw=1.45)
    ink.circle(130, 36, 10, sw=1.4)
    ink.line(130, 46, 130, 90, sw=1.6)
    ink.line(130, 58, 112, 76, sw=1.45)
    ink.line(130, 58, 150, 74, sw=1.45)
    ink.line(130, 90, 114, 122, sw=1.45)
    ink.line(130, 90, 148, 122, sw=1.45)


def kilim_zigzag(ink):
    ink.path("M16 40 L46 100 L76 40 L106 100 L136 40 L166 100 L190 50", sw=1.6, fill="none")
    ink.path("M16 70 L46 130 L76 70 L106 130 L136 70 L166 130 L190 80", sw=1.45, fill="none")


def soumak_palmette(ink):
    for cx, cy in ((50, 50), (120, 90), (50, 130)):
        ink.path(
            f"M{cx} {cy} C{cx-20} {cy-16} {cx-8} {cy-28} {cx} {cy-8} "
            f"C{cx+8} {cy-28} {cx+20} {cy-16} {cx} {cy} Z",
            sw=1.4,
            fill="#fff",
        )


def soumak_octagon(ink):
    octagon(ink, 90, 80, 48)
    octagon(ink, 90, 80, 30)
    ink.line(90, 50, 90, 110, sw=1.4)
    ink.line(60, 80, 120, 80, sw=1.4)
    ink.line(72, 62, 64, 52, sw=1.3)
    ink.line(108, 62, 116, 52, sw=1.3)
    ink.line(72, 98, 64, 108, sw=1.3)
    ink.line(108, 98, 116, 108, sw=1.3)


def soumak_dog(ink):
    ink.path(
        "M16 90 L36 60 L52 90 L68 58 L84 90 L100 60 L116 90 L132 58 L148 90 L164 62 L180 90",
        sw=1.6,
        fill="none",
    )


def soumak_flame(ink):
    ink.path(
        "M100 20 C130 40 150 70 140 110 C160 90 170 130 140 150 "
        "C110 160 70 140 80 100 C50 120 40 70 70 50 C80 30 90 28 100 20 Z",
        sw=1.55,
        fill="#fff",
    )
    star8(ink, 108, 96, 14, 0.45)


def dragon_lattice(ink):
    ink.path("M16 40 L50 20 L84 48 L118 18 L152 46 L186 22", sw=1.5, fill="none")
    ink.path("M16 80 L50 60 L84 88 L118 58 L152 86 L186 62", sw=1.5, fill="none")
    ink.path("M16 120 L50 100 L84 128 L118 98 L152 126 L186 102", sw=1.5, fill="none")
    for cx, cy in ((50, 40), (118, 78), (84, 108)):
        rosette(ink, cx, cy, 7)


def dragon_beast(ink):
    ink.path(
        "M20 90 C40 70 70 60 100 78 C130 96 150 70 180 80",
        sw=1.6,
        fill="none",
    )
    ink.path("M30 90 L24 110 M48 78 L40 100 M70 70 L64 96 M120 88 L114 110", sw=1.35, fill="none")
    ink.circle(36, 84, 2, sw=1, fill="#111")
    ink.circle(58, 74, 2, sw=1, fill="#111")
    ink.circle(86, 76, 2, sw=1, fill="#111")
    ink.poly([(168, 70), (190, 62), (184, 84), (166, 86)])
    ink.path("M180 78 C186 96 170 110 160 100", sw=1.35, fill="none")
    rosette(ink, 176, 108, 6)


def perepedil_horn(ink):
    horn(ink, 36, 40, 1)
    horn(ink, 70, 46, -1)
    horn(ink, 110, 40, 1)
    horn(ink, 144, 46, -1)
    horn(ink, 36, 100, 1)
    horn(ink, 70, 106, -1)
    horn(ink, 110, 100, 1)
    horn(ink, 144, 106, -1)


def perepedil_oct(ink):
    octagon(ink, 90, 84, 50)
    ink.line(70, 70, 58, 56, sw=1.4)
    ink.line(110, 70, 122, 56, sw=1.4)
    ink.line(70, 98, 58, 112, sw=1.4)
    ink.line(110, 98, 122, 112, sw=1.4)
    diamond(ink, 90, 84, 14, 18)


def perepedil_sprig(ink):
    ink.line(90, 140, 90, 40, sw=1.5)
    rosette(ink, 90, 32, 10)
    rosette(ink, 64, 70, 8)
    rosette(ink, 116, 96, 8)
    ink.path("M90 70 C74 60 66 74 64 70", sw=1.25, fill="none")
    ink.path("M90 96 C106 86 114 100 116 96", sw=1.25, fill="none")


def farahan_vase(ink):
    ink.path(
        "M70 90 H130 L122 130 H78 Z M64 90 H136 L140 78 H60 Z M86 78 V60 H114 V78",
        sw=1.45,
        fill="#fff",
    )
    ink.path("M100 60 C80 30 60 40 56 22", sw=1.4, fill="none")
    ink.path("M100 60 C120 28 146 40 150 20", sw=1.4, fill="none")
    rosette(ink, 100, 36, 8)
    rosette(ink, 70, 40, 6)
    rosette(ink, 132, 42, 6)


def farahan_niche(ink):
    ink.path(
        "M30 150 H170 V70 C170 30 30 30 30 70 Z",
        sw=1.55,
        fill="#fff",
    )
    ink.path("M46 70 C46 46 154 46 154 70", sw=1.3, fill="none")


def farahan_palmette(ink):
    ink.path(
        "M100 150 L100 70 L70 30 L100 50 L130 20 L112 70 Z",
        sw=1.5,
        fill="#fff",
    )
    ink.path("M100 150 C80 120 60 130 40 110", sw=1.35, fill="none")
    ink.path("M100 150 C120 120 140 130 160 110", sw=1.35, fill="none")


def farahan_spandrel(ink):
    ink.path("M20 20 H120 V140 C60 140 20 80 20 20 Z", sw=1.5, fill="#fff")
    ink.path("M36 36 C70 40 90 80 80 120", sw=1.3, fill="none")
    rosette(ink, 70, 70, 10)


def bidjar_lattice(ink):
    for r in range(2):
        for c in range(2):
            diamond(ink, 55 + c * 80, 50 + r * 70, 30, 28)
            rosette(ink, 55 + c * 80, 50 + r * 70, 8)
    ink.path("M20 20 L40 8 L70 24", sw=1.3, fill="none")
    ink.path("M100 16 L130 6 L160 22", sw=1.3, fill="none")


def bidjar_lozenge(ink):
    diamond(ink, 60, 80, 28, 40)
    diamond(ink, 130, 80, 28, 40)
    ink.line(88, 80, 102, 80, sw=1.4)
    ink.path("M60 48 C52 30 70 28 64 46", sw=1.25, fill="none")
    ink.path("M130 48 C122 30 140 28 134 46", sw=1.25, fill="none")


def bidjar_leaf(ink):
    x = 16
    while x < 170:
        ink.path(f"M{x} 100 L{x+14} 40 L{x+22} 70 L{x+30} 36 L{x+36} 100", sw=1.35, fill="none")
        x += 48


def kurdish_medallion(ink):
    ink.poly([
        (16, 70), (40, 40), (70, 28), (100, 40), (130, 28), (160, 40), (184, 70),
        (160, 100), (130, 112), (100, 100), (70, 112), (40, 100),
    ])
    ink.path("M40 40 L28 22 L52 30", sw=1.35, fill="none")
    ink.path("M160 40 L172 22 L148 30", sw=1.35, fill="none")
    ink.path("M40 100 L28 122 L52 112", sw=1.35, fill="none")
    ink.path("M160 100 L172 122 L148 112", sw=1.35, fill="none")
    ink.line(40, 70, 160, 70, sw=1.35)


def navajo_diamonds(ink):
    diamond(ink, 70, 84, 40, 56)
    diamond(ink, 130, 84, 40, 56)
    # Interlock: the overlap is drawn again so the join reads.
    ink.line(100, 40, 100, 128, sw=1.3)
    ink.rect(16, 16, 168, 140, sw=1.3, fill="none")


MOTIFS = [
    ("tekke-gul", "0 0 180 170", tekke_gul),
    ("tekke-minor", "0 0 180 160", tekke_minor),
    ("tekke-octagon", "0 0 200 120", tekke_octagon),
    ("tekke-horn", "0 0 200 120", tekke_horn),
    ("tekke-elem", "0 0 200 120", tekke_elem),
    ("yomut-niche", "0 0 180 170", yomut_niche),
    ("yomut-spandrel", "0 0 180 150", yomut_spandrel),
    ("yomut-boteh", "0 0 160 160", yomut_boteh),
    ("yomut-chequer", "0 0 180 150", yomut_chequer),
    ("ersari-palmette", "0 0 200 150", ersari_palmette),
    ("ersari-rosette", "0 0 200 150", ersari_rosette),
    ("ersari-border", "0 0 200 120", ersari_border),
    ("ersari-lozenge", "0 0 180 120", ersari_lozenge),
    ("ensi-quarters", "0 0 200 150", ensi_quarters),
    ("ensi-polygon", "0 0 200 130", ensi_polygon),
    ("ensi-chevron", "0 0 200 110", ensi_chevron),
    ("ensi-meander", "0 0 200 120", ensi_meander),
    ("heriz-medallion", "0 0 200 180", heriz_medallion),
    ("heriz-blossom", "0 0 200 170", heriz_blossom),
    ("heriz-meander", "0 0 200 120", heriz_meander),
    ("senneh-boteh", "0 0 200 160", senneh_boteh),
    ("senneh-diagonal", "0 0 200 160", senneh_diagonal),
    ("qashqai-niche", "0 0 200 180", qashqai_niche),
    ("qashqai-boteh", "0 0 180 170", qashqai_boteh),
    ("qashqai-bird", "0 0 200 150", qashqai_bird),
    ("qashqai-lattice", "0 0 200 160", qashqai_lattice),
    ("gabbeh-pair", "0 0 200 140", gabbeh_pair),
    ("gabbeh-graze", "0 0 180 140", gabbeh_graze),
    ("gabbeh-camel", "0 0 200 140", gabbeh_camel),
    ("gabbeh-rosette", "0 0 180 150", gabbeh_rosette),
    ("gabbeh-tally", "0 0 180 160", gabbeh_tally),
    ("baluch-beast", "0 0 200 180", baluch_beast),
    ("baluch-star", "0 0 200 180", baluch_star),
    ("baluch-lattice", "0 0 200 170", baluch_lattice),
    ("baluch-hook", "0 0 180 160", baluch_hook),
    ("baluch-x", "0 0 160 120", baluch_x),
    ("kazak-lozenge", "0 0 200 170", kazak_lozenge),
    ("kazak-niche", "0 0 200 160", kazak_niche),
    ("kazak-memling", "0 0 200 170", kazak_memling),
    ("kazak-crab", "0 0 200 150", kazak_crab),
    ("kazak-sun", "0 0 200 170", kazak_sun),
    ("shirvan-lozenge", "0 0 200 170", shirvan_lozenge),
    ("shirvan-s", "0 0 200 120", shirvan_s),
    ("shirvan-cross", "0 0 180 120", shirvan_cross),
    ("karabagh-diamond", "0 0 200 190", karabagh_diamond),
    ("karabagh-boteh", "0 0 200 160", karabagh_boteh),
    ("lezghi-star", "0 0 200 200", lezghi_star),
    ("lezghi-cross", "0 0 200 180", lezghi_cross),
    ("konya-star", "0 0 200 170", konya_star),
    ("konya-border", "0 0 200 120", konya_border),
    ("oushak-medallion", "0 0 200 180", oushak_medallion),
    ("oushak-rosette", "0 0 160 170", oushak_rosette),
    ("oushak-star", "0 0 200 180", oushak_star),
    ("hereke-arabesque", "0 0 200 160", hereke_arabesque),
    ("hereke-palmette", "0 0 200 130", hereke_palmette),
    ("mamluk-medallion", "0 0 200 170", mamluk_medallion),
    ("mamluk-papyrus", "0 0 200 160", mamluk_papyrus),
    ("mamluk-cartouche", "0 0 200 140", mamluk_cartouche),
    ("khotan-cluster", "0 0 200 160", khotan_cluster),
    ("khotan-sprig", "0 0 180 150", khotan_sprig),
    ("khotan-wave", "0 0 210 150", khotan_wave),
    ("kilim-stem", "0 0 160 170", kilim_stem),
    ("kilim-figure", "0 0 180 140", kilim_figure),
    ("kilim-zigzag", "0 0 200 150", kilim_zigzag),
    ("soumak-palmette", "0 0 180 160", soumak_palmette),
    ("soumak-octagon", "0 0 180 160", soumak_octagon),
    ("soumak-dog", "0 0 200 120", soumak_dog),
    ("soumak-flame", "0 0 200 180", soumak_flame),
    ("cauc-leaf", "0 0 200 150", dragon_lattice),
    ("cauc-dragon", "0 0 200 140", dragon_beast),
    ("perepedil-horn", "0 0 200 150", perepedil_horn),
    ("perepedil-octagon", "0 0 180 160", perepedil_oct),
    ("perepedil-sprig", "0 0 180 160", perepedil_sprig),
    ("farahan-vase", "0 0 200 160", farahan_vase),
    ("farahan-niche", "0 0 200 170", farahan_niche),
    ("farahan-palmette", "0 0 200 170", farahan_palmette),
    ("farahan-spandrel", "0 0 160 160", farahan_spandrel),
    ("bidjar-lattice", "0 0 200 160", bidjar_lattice),
    ("bidjar-lozenge", "0 0 200 140", bidjar_lozenge),
    ("bidjar-leaf", "0 0 200 120", bidjar_leaf),
    ("kurdish-medallion", "0 0 200 140", kurdish_medallion),
    ("navajo-diamonds", "0 0 200 170", navajo_diamonds),
]


def all_symbols():
    return [_sym(*item) for item in MOTIFS]
