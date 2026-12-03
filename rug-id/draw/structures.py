"""Shared knot and structure plates. Each one is a numbered step diagram."""

from draw.ink import Ink, along


def _sym(sid, vb, draw):
    ink = Ink()
    draw(ink)
    return sid, vb, ink.body()


def knot_symmetric(ink):
    # Two warps. Each is wrapped. Both cut ends rise between them.
    ink.warp(96, 36, 18, 118)
    ink.warp(142, 36, 18, 118)
    ink.text(100, 28, "A")
    ink.text(146, 28, "B")
    # 3. Cut ends rise in front, between the warps.
    ink.tube_seg(114, 78, 114, 44)
    ink.tube_seg(132, 78, 132, 44)
    ink.cut(114, 36)
    ink.cut(132, 36)
    # 1. Yarn brought up between the warps.
    ink.tube_seg(114, 128, 132, 128)
    ink.arrow(70, 168, 114, 140)
    ink.text(12, 176, "START")
    ink.step(123, 150, 1)
    # 2. Around A. The strand stops where it passes behind the warp.
    ink.tube_seg(96, 118, 68, 118)
    ink.tube_seg(68, 118, 68, 78)
    ink.tube_seg(68, 78, 96, 78)
    ink.arrow(68, 110, 68, 88)
    ink.step(48, 98, 2)
    # Around B.
    ink.tube_seg(160, 118, 188, 118)
    ink.tube_seg(188, 118, 188, 78)
    ink.tube_seg(188, 78, 160, 78)
    ink.arrow(188, 110, 188, 88)
    ink.step(206, 98, 3)
    ink.text(176, 188, "ENDS")


def knot_open_left(ink):
    # Wraps warp B only. Passes behind warp A, so the open side faces left.
    ink.warp(78, 40, 18, 110)
    ink.warp(138, 40, 18, 110)
    ink.text(82, 32, "A")
    ink.text(142, 32, "B")
    ink.text(8, 70, "OPEN")
    # 1. In from the open (left) side. Stops at A, where it goes behind.
    ink.tube_seg(16, 150, 16, 100)
    ink.tube_seg(16, 100, 78, 100)
    ink.arrow(16, 140, 16, 112)
    ink.step(16, 82, 1)
    ink.text(8, 176, "START")
    # 2. Full wrap of B. Breaks behind B.
    ink.tube_seg(96, 100, 138, 100)
    ink.tube_seg(156, 92, 176, 92)
    ink.tube_seg(176, 92, 176, 128)
    ink.tube_seg(176, 128, 156, 136)
    ink.arrow(176, 104, 176, 122)
    ink.step(198, 112, 2)
    # 3. Both ends rise between the warps.
    ink.tube_seg(108, 100, 108, 48)
    ink.tube_seg(122, 92, 122, 48)
    ink.cut(108, 40)
    ink.cut(122, 40)
    ink.step(115, 70, 3)
    ink.text(168, 188, "ENDS")


def knot_open_right(ink):
    # Mirror of the open-left knot. Wraps warp A. Open side faces right.
    ink.warp(78, 40, 18, 110)
    ink.warp(138, 40, 18, 110)
    ink.text(82, 32, "A")
    ink.text(142, 32, "B")
    ink.text(188, 70, "OPEN")
    ink.tube_seg(220, 150, 220, 100)
    ink.tube_seg(220, 100, 156, 100)
    ink.arrow(220, 140, 220, 112)
    ink.step(220, 82, 1)
    ink.text(188, 176, "START")
    ink.tube_seg(138, 100, 96, 100)
    ink.tube_seg(78, 92, 58, 92)
    ink.tube_seg(58, 92, 58, 128)
    ink.tube_seg(58, 128, 78, 136)
    ink.arrow(58, 104, 58, 122)
    ink.step(40, 112, 2)
    ink.tube_seg(128, 100, 128, 48)
    ink.tube_seg(114, 92, 114, 48)
    ink.cut(128, 40)
    ink.cut(114, 40)
    ink.step(121, 70, 3)
    ink.text(16, 188, "ENDS")


def knot_jufti(ink):
    # One asymmetrical knot around four warps. Open to the left.
    xs = (36, 78, 120, 162)
    for i, x in enumerate(xs):
        ink.warp(x, 32, 14, 120)
        ink.text(x + 2, 22, str(i + 1), size=10)
    ink.tube_seg(16, 150, 16, 90)
    ink.tube_seg(16, 90, 36, 90)
    ink.arrow(16, 140, 16, 104)
    ink.step(16, 72, 1)
    # Passes behind warps 1–3: visible only in the gaps, then wraps warp 4.
    ink.tube_seg(50, 96, 78, 96)
    ink.tube_seg(92, 96, 120, 96)
    ink.tube_seg(134, 96, 162, 96)
    ink.tube_seg(176, 84, 200, 84)
    ink.tube_seg(200, 84, 200, 128)
    ink.tube_seg(200, 128, 176, 142)
    ink.arrow(200, 96, 200, 120)
    ink.step(220, 108, 2)
    ink.tube_seg(148, 90, 148, 44)
    ink.cut(148, 36)
    ink.tube_seg(24, 96, 24, 48)
    ink.cut(24, 40)
    ink.step(148, 68, 3)
    ink.text(16, 186, "FOUR WARPS")
    ink.text(150, 186, "OPEN LEFT")


def plate_back(ink):
    ink.text(16, 22, "BACK")
    pts = [
        (40, 40), (78, 36), (118, 44), (156, 34),
        (48, 72), (86, 78), (124, 66), (166, 74),
        (36, 108), (82, 100), (128, 112), (160, 104),
    ]
    for i, (x, y) in enumerate(pts):
        ink.circle(x, y, 2.4 + (i % 3) * 0.45, sw=1, fill="#111")
    ink.text(16, 132, "KNOTS")


def plate_grid(ink):
    ink.text(16, 22, "GRID")
    for row in range(3):
        for col in range(5):
            ink.circle(40 + col * 32, 48 + row * 28, 2.1, sw=1, fill="#111")


def plate_fringe(ink):
    ink.text(16, 18, "WARP")
    for x in (40, 64, 88, 112, 136):
        ink.warp(x - 5, 28, 10, 78)
        ink.tube_seg(x, 106, x, 132, width=6)
        ink.cut(x, 140)
    ink.arrow(150, 80, 150, 124)
    ink.text(148, 70, "END", anchor="middle")


def plate_sewn(ink):
    ink.rect(24, 24, 132, 36, sw=1.45)
    ink.text(32, 46, "RUG")
    ink.line(24, 78, 156, 78, dash="3 3")
    ink.text(32, 74, "JOIN")
    for x in (40, 64, 88, 112, 136):
        ink.tube_seg(x, 88, x, 124, width=6)
        ink.cut(x, 132)
    ink.text(16, 146, "SEWN")


def plate_abrash(ink):
    ink.text(16, 16, "ABRASH")
    bands = (18, 10, 6, 14)
    for i, gap in enumerate(bands):
        y = 28 + i * 22
        ink.rect(24, y, 152, 16, sw=1.2, fill="#fff")
        dots = []
        x = 30
        while x < 170:
            dots.append((x, y + 8))
            x += gap
        ink.dots(dots, r=0.85)


def plate_corrosion(ink):
    ink.text(12, 16, "WORN")
    for i, x in enumerate((36, 52, 84, 100, 132, 148)):
        ink.warp(x, 28, 8, 72)
    # Two pile columns stop short. Stipple marks the worn yarn.
    for x in (68, 116):
        ink.warp(x, 28, 8, 40)
        ink.dots(along(x + 4, 30, x + 4, 64, 8), r=0.8)
    ink.arrow(168, 40, 168, 64)
    ink.text(156, 112, "LOW")


def structure_wefts(ink):
    for x in (36, 68, 100, 132, 164, 196):
        ink.warp(x - 5, 28, 10, 70)
        ink.text(x - 4, 112, "W", size=9)
    # Under, over, under. Under segments are drawn before a second pass... 
    # Warps are already drawn. Over segments sit on top. Under segments stop at the warp.
    # Pass 1, under the odd warps: gaps between warps only, lower line.
    ink.tube_seg(24, 78, 31, 78, stipple=False, width=6.4)
    ink.tube_seg(41, 78, 63, 78, stipple=False, width=6.4)
    ink.tube_seg(73, 78, 95, 78, stipple=False, width=6.4)
    ink.tube_seg(105, 78, 127, 78, stipple=False, width=6.4)
    ink.tube_seg(137, 78, 159, 78, stipple=False, width=6.4)
    ink.tube_seg(169, 78, 191, 78, stipple=False, width=6.4)
    ink.tube_seg(201, 78, 210, 78, stipple=False, width=6.4)
    ink.text(8, 52, "WARP", size=9)
    ink.text(8, 92, "WEFT", size=9)
    ink.arrow(24, 66, 200, 66)
    ink.step(24, 66, 1)


def structure_depressed(ink):
    # End view. Alternate warps sit lower after a tight weft.
    for i, x in enumerate((40, 78, 116, 154)):
        ink.oval(x, 36, 10, 14)
        ink.oval(x + 18, 78, 10, 14)
    ink.tube_seg(22, 58, 196, 92, stipple=True, width=6)
    ink.arrow(170, 40, 188, 78)
    ink.step(196, 48, 1)
    ink.text(16, 120, "OFFSET")
    ink.text(120, 132, "PULL", size=10)


def structure_baluch(ink):
    # Side section. 1 knot, 2 two wefts, 3 cut pile. One tuft stippled.
    ink.text(8, 16, "PILE", size=10)
    for x in (48, 92, 136, 180, 224):
        ink.oval(x, 78, 12, 8)
        ink.oval(x, 118, 12, 8)
    # Knot loops over the upper warps.
    for x in (48, 92, 136, 180, 224):
        ink.path(f"M{x-10:.0f} 78 C{x-16:.0f} 58 {x+16:.0f} 58 {x+10:.0f} 78", sw=1.5, fill="none")
    # Working tuft, the one being cut.
    ink.tube_seg(136, 62, 128, 28)
    ink.tube_seg(136, 62, 146, 26)
    ink.dots(along(132, 58, 128, 30, 6))
    ink.cut(128, 22)
    ink.cut(146, 20)
    ink.step(112, 36, 3)
    # Two weft shoots.
    ink.tube_seg(24, 96, 256, 96, stipple=False, width=5.5)
    ink.tube_seg(24, 106, 256, 106, stipple=False, width=5.5)
    ink.step(20, 100, 2)
    ink.step(48, 58, 1)
    ink.text(8, 78, "KNOT", size=9)
    ink.text(200, 92, "WEFT", size=9)
    ink.line(24, 18, 250, 18, dash="3 2")
    ink.text(210, 14, "CUT", size=9)


def step_warp(ink):
    ink.line(20, 22, 160, 22, sw=1.45)
    ink.line(20, 98, 160, 98, sw=1.45)
    ink.text(16, 16, "A", size=10)
    ink.text(150, 16, "B", size=10)
    for x in (36, 60, 84, 108, 132):
        ink.warp(x, 22, 8, 76)
    ink.text(16, 116, "START")
    ink.arrow(48, 114, 48, 90)
    ink.step(70, 114, 1)


def step_knot(ink):
    for x in (40, 68, 104, 132):
        ink.warp(x, 16, 10, 88)
    # One stippled knot on the middle pair, ends cut.
    ink.tube_seg(78, 28, 58, 28)
    ink.tube_seg(58, 28, 58, 62)
    ink.tube_seg(58, 62, 78, 74)
    ink.tube_seg(96, 28, 114, 28)
    ink.tube_seg(114, 28, 114, 62)
    ink.tube_seg(114, 62, 96, 74)
    ink.tube_seg(82, 28, 82, 12)
    ink.tube_seg(90, 28, 90, 12)
    ink.cut(82, 8, rot=0)
    ink.cut(90, 8)
    ink.step(40, 108, 1)
    ink.arrow(70, 70, 86, 40)
    ink.text(16, 116, "TIE")


def step_weft(ink):
    for x in (36, 64, 92, 120, 148):
        ink.warp(x - 4, 16, 8, 88)
    ink.tube_seg(20, 62, 32, 62)
    ink.tube_seg(40, 62, 60, 62)
    ink.tube_seg(68, 62, 88, 62)
    ink.tube_seg(96, 62, 116, 62)
    ink.tube_seg(124, 62, 144, 62)
    ink.tube_seg(152, 62, 166, 62)
    ink.arrow(24, 48, 150, 48)
    ink.step(24, 48, 1)
    ink.text(16, 112, "WEFT")


def step_cut(ink):
    ink.line(24, 28, 156, 28, dash="3 2.5")
    ink.text(24, 22, "CUT", size=10)
    for x in (44, 72, 100, 128):
        ink.tube_seg(x, 40, x, 78, width=6)
        ink.cut(x, 86)
    ink.arrow(148, 36, 148, 70)
    ink.step(148, 56, 1)
    ink.text(16, 110, "PILE")


def layout_border(ink):
    ink.rect(14, 14, 172, 132, sw=1.45, fill="none")
    ink.rect(28, 26, 144, 108, sw=1.45, fill="none")
    ink.rect(40, 38, 120, 84, sw=1.3, fill="none")
    ink.rect(56, 52, 88, 56, sw=1.3, fill="#fff")
    ink.text(78, 84, "FIELD", size=10)
    ink.text(62, 48, "GUARD", size=8)
    ink.text(48, 36, "MAIN", size=9)


def motif_medallion(ink):
    ink.path(
        "M80 22 C104 22 116 36 124 52 C136 58 150 72 150 90 "
        "C150 108 136 122 124 128 C116 144 104 158 80 158 "
        "C56 158 44 144 36 128 C24 122 10 108 10 90 "
        "C10 72 24 58 36 52 C44 36 56 22 80 22 Z",
        sw=1.6,
        fill="#fff",
    )
    ink.path(
        "M80 36 C98 36 108 48 114 60 C122 66 134 76 134 90 "
        "C134 104 122 114 114 120 C108 132 98 144 80 144 "
        "C62 144 52 132 46 120 C38 114 26 104 26 90 "
        "C26 76 38 66 46 60 C52 48 62 36 80 36 Z",
        sw=1.35,
        fill="none",
    )


def motif_bota(ink):
    ink.path(
        "M78 142 C48 132 28 100 36 64 C44 28 74 16 86 12 "
        "C96 40 92 68 74 84 C102 74 124 96 118 124 "
        "C110 150 92 152 78 142 Z",
        sw=1.6,
        fill="#fff",
    )
    ink.path("M80 120 C70 90 78 60 90 36", sw=1.3, fill="none")
    ink.path("M74 96 C88 90 96 100 90 112", sw=1.3, fill="none")


def motif_lattice(ink):
    # Hollow bands, over-and-under, the way a cane grid is drawn.
    cols = (28, 58, 88, 118)
    rows = (24, 52, 80, 108)
    for x in cols:
        y = 16
        for row in rows:
            ink.rect(x, y, 10, row - y, sw=1.3, fill="#fff")
            y = row + 10
        ink.rect(x, y, 10, 130 - y, sw=1.3, fill="#fff")
    for y in rows:
        x = 16
        for col in cols:
            ink.rect(x, y, col - x, 10, sw=1.3, fill="#fff")
            x = col + 10
        ink.rect(x, y, 150 - x, 10, sw=1.3, fill="#fff")


def edge_overcast(ink):
    ink.warp(78, 16, 14, 128)
    ink.text(96, 28, "CORD", size=9)
    # Stitches cross the cord. The working yarn is stippled.
    y = 28
    direction = 1
    for n in range(1, 6):
        y2 = y + 18
        if direction == 1:
            ink.tube_seg(60, y, 110, y2)
            ink.arrow(70, y + 2, 100, y2 - 4)
        else:
            ink.tube_seg(110, y, 60, y2)
            ink.arrow(100, y + 2, 70, y2 - 4)
        ink.step(48 if direction == 1 else 124, (y + y2) / 2, n)
        y = y2
        direction *= -1
    ink.text(16, 156, "SIDE")


def edge_flatweave(ink):
    for x in (40, 64, 88, 112, 136):
        ink.warp(x - 4, 12, 8, 126)
        ink.cut(x, 146)
    # Plain-weave band: over-under wefts.
    for i, y in enumerate((48, 60, 72, 84)):
        x = 28
        for col, cx in enumerate((40, 64, 88, 112, 136)):
            if (col + i) % 2 == 0:
                ink.rect(x, y, cx - 6 - x, 6, sw=1.15, fill="#fff")
            x = cx + 6
        ink.rect(x, y, 148 - x, 6, sw=1.15, fill="#fff")
    ink.step(20, 66, 1)
    ink.text(12, 28, "END", size=9)
    ink.arrow(148, 100, 148, 136)


def edge_braid(ink):
    ink.warp(48, 12, 8, 36)
    ink.warp(76, 12, 8, 36)
    ink.warp(104, 12, 8, 36)
    ink.text(16, 24, "A", size=10)
    ink.text(118, 24, "B", size=10)
    ink.tube_seg(52, 48, 108, 78)
    ink.tube_seg(108, 48, 52, 108)
    ink.tube_seg(80, 48, 80, 128)
    ink.arrow(60, 56, 96, 72)
    ink.step(28, 64, 1)
    ink.step(128, 96, 2)
    ink.step(96, 124, 3)
    ink.cut(80, 138)
    ink.text(16, 146, "END")


def edge_selvedge(ink):
    # Two passes over four warps. The return is drawn only in the gaps, so it reads as behind.
    xs = (48, 70, 92, 114)
    for x in xs:
        ink.warp(x, 20, 12, 120)
    ink.tube_seg(40, 48, 132, 48)
    ink.arrow(52, 40, 120, 40)
    ink.step(24, 48, 1)
    # Return, behind: short segments between the warps.
    ink.tube_seg(60, 66, 70, 66)
    ink.tube_seg(82, 66, 92, 66)
    ink.tube_seg(104, 66, 114, 66)
    ink.tube_seg(40, 84, 132, 84)
    ink.arrow(52, 76, 120, 76)
    ink.step(24, 84, 2)
    ink.tube_seg(60, 102, 70, 102)
    ink.tube_seg(82, 102, 92, 102)
    ink.tube_seg(104, 102, 114, 102)
    ink.text(16, 154, "CORD")


def dye_natural(ink):
    ink.rect(16, 16, 168, 48, sw=1.45, fill="#fff")
    ink.text(100, 46, "NATURAL", size=16, anchor="middle")


def dye_synthetic(ink):
    ink.rect(16, 16, 168, 48, sw=1.45, fill="#fff")
    ink.text(100, 46, "SYNTHETIC", size=16, anchor="middle")


def step_soumak(ink):
    xs = [28 + i * 22 for i in range(8)]
    for x in xs:
        ink.warp(x, 36, 10, 100)
    # Over four, back under two. Stippled working weft.
    # First forward pass over warps 0-3, sitting on top.
    ink.tube_seg(20, 70, xs[0], 70)
    ink.tube_seg(xs[0] + 10, 70, xs[1], 70)
    ink.tube_seg(xs[1] + 10, 70, xs[2], 70)
    ink.tube_seg(xs[2] + 10, 70, xs[3], 70)
    ink.tube_seg(xs[3] + 10, 70, xs[4] - 2, 70)
    ink.arrow(30, 58, 100, 58)
    ink.step(40, 52, 1)
    # Back under two: a lower return that stops behind warps 3 and 2.
    ink.tube_seg(xs[4] - 2, 86, xs[3] + 10, 86)
    ink.tube_seg(xs[3], 86, xs[2] + 10, 86)
    ink.arrow(xs[4] - 8, 98, xs[2] + 16, 98)
    ink.step(xs[3], 112, 2)
    ink.text(16, 28, "OVER 4")
    ink.text(120, 28, "UNDER 2")
    ink.text(16, 156, "SOUMAK")


def step_slit(ink):
    for x in (28, 48, 68, 112, 132, 152):
        ink.warp(x, 20, 8, 120)
    # Left colour turns back at the slit.
    for y in (40, 56, 72, 88, 104):
        ink.rect(24, y, 52, 7, sw=1.2, fill="#fff")
        ink.path(f"M76 {y:.0f} C86 {y:.0f} 86 {y+7:.0f} 76 {y+7:.0f}", sw=1.2, fill="none")
    for y in (40, 56, 72, 88, 104):
        ink.rect(108, y, 52, 7, sw=1.2, fill="#fff")
        ink.path(f"M108 {y:.0f} C98 {y:.0f} 98 {y+7:.0f} 108 {y+7:.0f}", sw=1.2, fill="none")
    ink.line(90, 28, 90, 132, dash="2 2")
    ink.text(78, 18, "SLIT", size=9)
    ink.arrow(70, 48, 82, 48)
    ink.step(90, 146, 1)


def step_navajo(ink):
    # One continuous warp, looped at the bottom, no cut end.
    ink.tube("M36 24 V100 H62 V24", width=7, stipple=along(36, 24, 36, 100, 8))
    ink.tube("M78 24 V100 H104 V24", width=7, stipple=[])
    ink.text(16, 18, "WARP", size=9)
    ink.step(48, 112, 1)
    ink.text(16, 148, "LOOP")
    ink.arrow(48, 128, 48, 108)
    # Interlock, no slit.
    ink.rect(150, 40, 28, 8, sw=1.2)
    ink.rect(168, 54, 28, 8, sw=1.2)
    ink.rect(150, 68, 28, 8, sw=1.2)
    ink.path("M178 48 C190 48 190 54 178 54", sw=1.2, fill="none")
    ink.text(148, 28, "JOIN", size=9)
    ink.step(196, 96, 2)
    ink.text(148, 112, "NO SLIT", size=9)


def step_hook(ink):
    # A woven base, a hook, and one pulled loop.
    for x in (36, 58, 80, 102):
        ink.warp(x, 70, 8, 70)
    for y in (86, 102, 118):
        ink.rect(28, y, 90, 6, sw=1.15, fill="#fff")
    ink.text(28, 64, "BASE", size=9)
    # Hook.
    ink.path("M150 20 V78 C150 96 132 96 132 80", sw=1.6, fill="none")
    ink.text(156, 28, "HOOK", size=9)
    # Loop pulled through, stippled.
    ink.tube_seg(70, 86, 70, 40)
    ink.tube_seg(86, 86, 86, 48)
    ink.path("M70 40 C70 24 86 24 86 48", sw=7.2, fill="none", cap="butt")
    ink.path("M70 40 C70 24 86 24 86 48", sw=4.4, fill="none", stroke="#fff", cap="butt")
    ink.dots(along(74, 36, 84, 36, 3))
    ink.arrow(70, 78, 70, 50)
    ink.step(48, 40, 1)
    ink.text(28, 28, "LOOP", size=9)


def all_symbols():
    specs = [
        ("knot-symmetric", "0 0 240 200", knot_symmetric),
        ("knot-open-left", "0 0 240 200", knot_open_left),
        ("knot-open-right", "0 0 240 200", knot_open_right),
        ("knot-jufti", "0 0 280 200", knot_jufti),
        ("plate-back", "0 0 200 140", plate_back),
        ("plate-grid", "0 0 200 140", plate_grid),
        ("plate-fringe", "0 0 180 150", plate_fringe),
        ("plate-sewn", "0 0 180 150", plate_sewn),
        ("plate-abrash", "0 0 200 120", plate_abrash),
        ("plate-corrosion", "0 0 200 120", plate_corrosion),
        ("structure-wefts", "0 0 220 120", structure_wefts),
        ("structure-depressed", "0 0 220 140", structure_depressed),
        ("structure-baluch", "0 0 280 168", structure_baluch),
        ("step-warp", "0 0 180 120", step_warp),
        ("step-knot", "0 0 180 120", step_knot),
        ("step-weft", "0 0 180 120", step_weft),
        ("step-cut", "0 0 180 120", step_cut),
        ("layout-border", "0 0 200 160", layout_border),
        ("motif-medallion", "0 0 160 160", motif_medallion),
        ("motif-bota", "0 0 140 160", motif_bota),
        ("motif-lattice", "0 0 160 140", motif_lattice),
        ("edge-overcast", "0 0 140 160", edge_overcast),
        ("edge-flatweave", "0 0 160 150", edge_flatweave),
        ("edge-braid", "0 0 160 150", edge_braid),
        ("edge-selvedge", "0 0 180 160", edge_selvedge),
        ("dye-natural", "0 0 200 80", dye_natural),
        ("dye-synthetic", "0 0 200 80", dye_synthetic),
        ("step-soumak", "0 0 220 170", step_soumak),
        ("step-slit", "0 0 180 160", step_slit),
        ("step-navajo", "0 0 230 160", step_navajo),
        ("step-hook", "0 0 220 160", step_hook),
    ]
    return [_sym(*spec) for spec in specs]
