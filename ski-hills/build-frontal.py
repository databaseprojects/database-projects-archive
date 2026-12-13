#!/usr/bin/env python3
"""Front-facing trail maps.

Orthographic view. Each hill sets elevation, degrees above the horizon.
Pitch, the tilt up from a flat plan, is 90 minus elevation, so 0 elevation
is a side view and 90 is top-down. Cypress is elevation 15 (pitch 75).
Grass Mountain stays at elevation 73, which is the old pitch of 17.
Heights are stretched 1.5x. Ground depth toward the camera is stretched
by DEPTH_SCALE before projection, so a fixed 20 m interval opens on
gentle slopes and stays tight on steep ones. Cypress uses 2; Grass stays 1.
20 m contours are projected at their true elevation in metres, the same
unit as the ground, stretched 1.5x. Nearer ground hides lines behind it.
Shading is off unless SHADE_MODE is soft or contrast. Either look is a
grey hillshade under the contours, from one sun and the surface normals.
The paper stays white around it. There is no silhouette and no dark box.
A far contour loses to terrain a short depth in front of it, and stops
just under that ridge. Visibility has to hold for a few pixels, so a
contour stays one solid stroke. Runs sit a few metres above the surface.
Lifts sit higher and are the only dashed strokes. Run names are drawn
only when a hill asks for them, and the page hides that layer until it
is switched on.

Facing is the compass bearing the camera looks, in degrees clockwise from
north. 0 looks due north: the viewer stands south of the hill, west is on the
left, east is on the right. It is not a math angle from east, and it is not
the downhill aspect. 335 looked up Cypress's fall line, 25° west of north.
Default camera facing, for a hill with no hand-set facing: point toward the
flattest side, the side that shows the most runs, same as the plan map.
fall_line weights the downhill direction by run length, then orient() turns
the summit away from the viewer. Hand-set facings are passed in radians and
are not flipped: Cypress 0, Grass Mountain 0. Grouse Mountain and Mt Seymour
use that default, with Cypress's elevation and depth. Grass is not re-rendered.
Contours use a wider DEM and fade softly at the frame edge.

    python3 ski-hills/build-frontal.py
"""
import base64
import bisect
import io
import json
import math
import os
import struct
import sys
from pathlib import Path

from osgeo import gdal
from PIL import Image, ImageDraw, ImageFilter, ImageFont

gdal.SetConfigOption("GDAL_HTTP_TIMEOUT", "60")
gdal.SetConfigOption("GDAL_HTTP_MAX_RETRY", "1")
gdal.SetConfigOption("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY")
gdal.SetConfigOption("CPL_VSIL_CURL_ALLOWED_EXTENSIONS", ".tif,.TIF")

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
from lean_paths import compact_points
from clip_contours import clip_and_simplify_line, off_sheet
from build_paths import BUILD_INPUTS, locate_input
from plan_lifts import lifts_from_plan


def _input(name):
    """Read a working file from build-inputs, then the ski-cache, then /tmp."""
    return locate_input(name)

GEOM = _input("cypress-mountain-geom.json")
# Wider than the old tight crop so the contour field reaches the frame.
DEM = _input("cypress-dem-wide.tif")
Z_SCALE = 1.5
# Ground depth (yr, toward the camera) is multiplied by this before
# projection. 1 is true scale. Cypress sets 2 so contour spacing tracks
# slope instead of the vertical stretch. Grass stays at 1.
DEPTH_SCALE = 2.0
# Metres. The occlusion test looks at terrain this far in front of a
# contour, so the near slope wins a near tie. Coordinates are not moved.
DEPTH_BIAS = 40.0
# Pixels under the near skyline. Screen y grows downward. Clipping only:
# nothing is stroked along the skyline.
RIDGE_MARGIN = 2.6
# Standing rule for every new bird's-eye build. A run that passes behind
# a ridge stays on the sheet at 10% opacity, so the line still reads
# around the ridge instead of being clipped out. A hill sets ridge_fade
# to None when those segments should be clipped instead.
RIDGE_FADE = 0.10
# Standing rule for the tree overlay. The wash is 10 m ESA WorldCover
# tree cover, drawn as a 10% #315b38 green. A 2.0 px corridor around each
# run and lift is left clear, so the tree edge sits against the trail
# and a narrow run stays distinct.
TREE_CLEAR = 2.0
# The skyline test misses a slope behind a mid-slope spur, so both
# contour families draw and cross. Screen cells keep the nearest terrain.
# A contour point `tol` metres behind the nearest sample within `reach`
# pixels is hidden. Runs and lifts do not use it. `y`, when set, limits
# the hide to that screen band. Samples outside the band still fill the grid.
DEPTH_GRIDS = {
    "tignes-val-d-isere": {
        "cell": 4.0,
        "reach": 10.0,
        "tol": 15.0,
    },
    # Castle, bottom third. The column horizon left the near ridge stacked.
    # The middle ski area and the top third are not tested.
    "castle-mountain-resort": {
        "cell": 5.0,
        "reach": 12.0,
        "tol": 20.0,
        "y": (2000.0 / 3.0, 1400.0),
    },
}
# Metres behind the nearest DEM surface at the same screen pixel.
# The run-window skyline never sees terrain outside that window, so a
# foreground ridge and the near side of a summit crest do not hide the
# contour that crosses them. A hill listed here also tests a 2000px
# z-buffer of the whole DEM. 12 m is tight enough to stop those crossings
# on Sunlight. The facing ski slope is not behind anything, so it stays
# one stroke. Hills not listed skip the test.
ZBUF_TOL = {
    "sunlight-mountain-resort": 12.0,
    # Snowbird (job 20261130sbz). At elevation 30 the far-slope contours drew
    # through the foreground ridges (left edge and along the bottom below the
    # base), stacking into dark bands. Contours only; runs, lifts, camera
    # and frame are unchanged. Not the cancelled ridge clip.
    "snowbird": 12.0,
    # Attitash peaks. The run-window skyline leaves both faces of the
    # summits, so farther contours still draw through the peak cutouts.
    # 12 m, the Sunlight / Snowbird tolerance, hides a contour that sits
    # behind the nearer face at the same pixel. Runs, lifts and the
    # camera stay as published. The tree wash is not rebuilt.
    "attitash-mountain-resort": 12.0,
    # Smugglers' Notch peaks. The run-window skyline leaves both faces of
    # the summits, so farther contours still draw through the peak cutouts.
    # 12 m, the same tolerance as Attitash, Sunlight and Snowbird, hides a
    # contour that sits behind the nearer face at the same pixel. Runs,
    # lifts and the camera stay as published. The tree wash is not rebuilt.
    "smugglers-notch-resort": 12.0,
}
ZBUF_N = 2000
# Each hill has its own tolerance, in pixels. The skyline test leaves
# both faces of the jagged peaks, so those contours cross. Screen y grows
# downward. A farther sample more than this far below the highest nearer
# sample in its column is hidden. Runs and lifts skip it.
# A hill with no entry here, and no other hand-tuned horizon entry, uses
# DEFAULT_FLOATING_HORIZON. See floating_horizon_for().
FLOATING_HORIZON = {
    "aletsch-arena": 3.0,  # Aletsch Arena, 3.0 px, PR #210
    "jasna-low-tatras": 5.0,  # Jasná Low Tatras, 5.0 px, PR #211; short dips stay drawn
    "bansko": 3.0,  # Bansko, 3.0 px, PR #211
    "borovets": 3.0,  # Borovets, 3.0 px, PR #211
    "skigebiet-garmisch-classic": 3.0,  # Garmisch-Classic, 3.0 px, PR #211
    "estacio-d-esqui-baqueira-beret": 3.0,  # Baqueira Beret, 3.0 px, PR #217
    # Top third only (HORIZON_REGION). The published 3.0 px pass
    # still runs first; see HORIZON_KEEP. Job 20261116fer.
    "fernie-alpine-resort": 1.0,
    "kicking-horse-resort": 3.0,  # Kicking Horse, 3.0 px
    "panorama-mountain-resort": 3.0,  # Panorama, 3.0 px
    "cypress-mountain": 3.0,  # Cypress, 3.0 px
    "grouse-mountain": 3.0,  # Grouse, 3.0 px
    # Gentle. A 4.5 px dip is the small bleed at the top of the ski line
    # and the top-left corner. Shorter grazes stay drawn.
    "marmot-basin": 4.5,
    # Norquay. Crowded back ridges hide more readily behind nearer ones.
    "mt-norquay": 3.0,
    # Front and back sheets share this. Only the right third may hide.
    "mount-washington-alpine-resort": 3.0,
    # Top third and bottom third only. The middle ski area stays drawn.
    "castle-mountain-resort": 3.0,
    # Bottom third only. The upper two thirds stay drawn.
    "apex-mountain-resort": 3.0,
    # Whistler Cross Country Connection. Bottom third only: back contours
    # were drawing through the near ridges there (Nov 5).
    "whistler-cross-country-connection": 3.0,
    # Revelstoke. Top half and the bottom-left corner (HORIZON_REGION
    # boxes). 1.0 px, job 20261116rev.
    "revelstoke-mountain-resort": 1.0,
    # Harper. Top-right corner only: back contours clipped through
    # ridges there after the locked facing (Nov 5). 1.0 px like Baker.
    "harper-mountain": 1.0,
    # Top of the sheet and the top-right corner. The ski slopes below stay drawn.
    "red-mountain-resort": 3.0,
    # Sunshine, whole sheet. The 1 px pass with no min-run left a wide
    # empty band below nearer crests (and 603 crossings at 30 m). 3.5 px
    # and a 28-sample hide (Fernie CONTOUR_TIGHT-style) sit the clip on
    # the ridge; the Stevens Pass no-cross tests keep crossings at 0.
    # Gaps are still rejoined by CONTOUR_CLEAR_JOIN only where nothing is crossed.
    "banff-sunshine-village": 3.5,
    # Whole sheet. Short grazes are given back by HORIZON_MIN_RUN.
    # The upper-left flank is exempt: see BACHELOR_FLANK.
    "mt-bachelor": 3.5,
    # Whitewater at facing 43.5, bottom-left only (HORIZON_REGION). Back
    # slopes behind the near foreground ridge were stacking on its face.
    "whitewater-ski-resort": 1.0,
    # Whistler. The 3 px pass from PR #306, kept. On its own it cut the
    # far ridges into dashes; HORIZON_MIN_RUN and CONTOUR_HOLD join them.
    "whistler-blackcomb": 3.0,
    # Mt Baker, top-left and bottom-left corners only (HORIZON_REGION).
    # Back slopes were drawing across the nearer ridge there. Baker had no
    # floating horizon at all. 3.0 px still left most crossings; 1.0 px
    # hides them while the corner contours stay full.
    "mt-baker": 1.0,
    # Alta, zoomed sheet at facing 149.2. Whole sheet, 1 px, as Sunshine:
    # back slopes were drawing through the top ridges and the bottom
    # ridges with no horizon pass at all.
    "alta-ski-area": 1.0,
    # Bogus Basin. Top half: back slopes were drawing through nearer ridges
    # (Banff Sunshine / Alta 1 px whole-sheet pattern, limited to the top
    # half via HORIZON_REGION).
    "bogus-basin-mountain-recreation-area": 1.0,
    # Sun Valley, Bald Mountain. Whole sheet, 2 px. Back-face contours were
    # drawing through the far crest along the top, the left-hand spur, and
    # the foreground folds at the bottom. 1 px nicked the open slopes; 2 px
    # stops those crossings. CONTOUR_CLEAR_JOIN puts a graze back when it
    # crosses nothing.
    "sun-valley-bald-mountain": 2.0,
    # Sasquatch. The sheet stays on the 1 px default from PR #507 so the
    # rest of the hill does not move. The top-left ridge is tighter: see
    # CONTOUR_TIGHT.
    "sasquatch-mountain-resort": 1.0,
    # Stevens Pass. The default 1 px / 4-sample pass (PR #507) still left
    # farther contours across nearer ridges. Same tolerance, kept explicitly
    # because the no-cross tests below make this hill hand-tuned.
    "stevens-pass": 1.0,
    # Park City. The default 1 px / 4-sample pass (PR #507) still left
    # farther contours across nearer ridges, mostly in the top third.
    # Same tolerance, kept explicitly because the no-cross tests below
    # make this hill hand-tuned. Facing and framing are unchanged.
    "park-city-mountain-resort": 1.0,
    # Breckenridge. Same 1 px default, kept explicitly because the no-cross
    # tests below make this hill hand-tuned.
    "breckenridge": 1.0,
    # Lake Louise. Same 1 px default, kept explicitly because the no-cross
    # tests below make this hill hand-tuned. Front and back share this pass.
    "lake-louise-ski-area": 1.0,
    # Mammoth Mountain. The default 1 px / 4-sample pass (PR #507) still left
    # farther contours across nearer ridges, mostly in the top third.
    # Same tolerance, kept explicitly because the no-cross tests below
    # make this hill hand-tuned. Facing and framing are unchanged.
    "mammoth-mountain": 1.0,
    # Palisades Tahoe (Olympic Valley). The default 1 px / 4-sample pass
    # (PR #507) still left farther contours across nearer ridges. Same
    # tolerance, kept explicitly because the no-cross tests below make
    # this hill hand-tuned. Facing and framing are unchanged.
    "palisades-tahoe-olympic-valley": 1.0,
    # Killington. The default 1 px / 4-sample pass (PR #507) still left
    # farther contours across nearer ridges. Same tolerance, kept
    # explicitly because the no-cross tests below make this hill
    # hand-tuned. Facing 250.5 and post_scale 0.8962 are unchanged.
    "killington-resort": 1.0,
    # Keystone. The default 1 px / 4-sample pass (PR #507) still left
    # farther contours across nearer ridges. Same tolerance, kept
    # explicitly because the no-cross tests below make this hill
    # hand-tuned. Facing and framing are unchanged.
    "keystone": 1.0,
    # Beaver Creek. The default 1 px / 4-sample pass (PR #507) still left
    # farther contours across nearer ridges. Same tolerance, kept
    # explicitly because the no-cross tests below make this hill
    # hand-tuned. Facing 185.87 is unchanged; frame_scale is 0.95.
    "beaver-creek": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261116jh
    "jackson-hole-mountain-resort": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261116cu
    "copper-mountain": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261116bw
    "big-white-ski-resort": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261116asp
    "aspen-snowmass": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261116tel
    "telluride-ski-area": 1.0,
    # Sun Peaks. Same 1 px pass the sheet already uses. The no-cross tests
    # are limited to the top half (HORIZON_NOCROSS_ONLY), so the bottom
    # half keeps this pass exactly. Job 20261116spc.
    "sun-peaks-resort": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261116sto
    "stowe-mountain-resort": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261116sgl
    "sugarloaf": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261118wfr
    "whitefish-mountain-resort": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261118tbl
    "timberline-lodge-ski-area": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261118pdz5
    "powder-mountain-ski-resort": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261118pg180
    "purgatory-resort": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261118bbr
    "bridger-bowl": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261120dvrc
    "deer-valley-resort": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261122vrc
    "vail": 1.0,
    # ridge clip (Stevens Pass no-cross tests), job 20261122bsrc
    "big-sky-resort": 1.0,
    # Attitash peaks. The sheet-wide 2.2 px / 28-sample crest pass (#797)
    # redrew the far face across the summits, so contour lines still ran
    # over the peak cutouts. 1.0 px with the no-cross tests below cuts a
    # farther contour where a nearer peak crest passes in front of it.
    # A dip shorter than 4 samples stays drawn unless that piece would
    # cross a nearer contour. Facing 161.9, the frame, runs and lifts
    # stay as they are. The skyline test is unchanged (40 m, 2.6 px).
    "attitash-mountain-resort": 1.0,
    # Smugglers' Notch peaks. The sheet already uses the default 1 px /
    # 4-sample pass, but without the no-cross tests a farther contour is
    # drawn back across the summit cutouts. 1.0 px, kept explicitly, cuts
    # that contour where a nearer peak crest passes in front of it. A dip
    # shorter than 4 samples stays drawn unless that piece would cross a
    # nearer contour. Facing, elevation, the frame, runs and lifts stay
    # as they are. The skyline test is unchanged (40 m, 2.6 px).
    "smugglers-notch-resort": 1.0,
}
# Consecutive contour samples. A floating-horizon dip shorter than this
# stays drawn, so a gentle slope does not break into dashes. A longer run
# stays hidden, which is the steep face. A hill with no entry here, and no
# other hand-tuned horizon entry, uses DEFAULT_HORIZON_MIN_RUN. A hill that
# sets a tolerance but not a min run still hides each sample on its own.
HORIZON_MIN_RUN = {
    "jasna-low-tatras": 80,
    # Top-third clip. A dip shorter than 4 samples is drawn back,
    # except where it would cross a nearer contour inside the region.
    # Below the top third the published 70-sample join is HORIZON_KEEP.
    "fernie-alpine-resort": 4,
    # Marmot. Only a real back-ridge run is hidden. Facing contours stay solid.
    "marmot-basin": 40,
    # Kicking Horse. Was 65, which let back-face contours graze along the
    # summit ridge and cross the front ones. 20 hides them; the short
    # grazes on the open slopes still stay one stroke.
    "kicking-horse-resort": 20,
    # Bachelor. Medium grazes stay drawn so the elevation lines join.
    "mt-bachelor": 80,
    # Whitewater bottom-left. Only a 30+ sample stretch behind the ridge hides.
    "whitewater-ski-resort": 4,
    # Mt Baker corners. A 4+ sample stretch behind the ridge hides.
    "mt-baker": 4,
    # Harper top-right. Only a 4+ sample stretch behind the ridge hides,
    # so short crest grazes stay one stroke.
    "harper-mountain": 4,
    # Bogus Basin top half. A 4+ sample stretch behind the ridge hides
    # (same as Baker / Harper corners).
    "bogus-basin-mountain-recreation-area": 4,
    # Sasquatch. Same 4-sample join as the default, so a short graze on
    # the rest of the sheet stays one stroke. The top-left ridge uses
    # the shorter dip in CONTOUR_TIGHT.
    "sasquatch-mountain-resort": 4,
    # Stevens Pass. A dip shorter than 4 samples is drawn back, same as the
    # default, except where that piece would cross a nearer contour.
    "stevens-pass": 4,
    # Park City. A dip shorter than 4 samples is drawn back, same as the
    # default, except where that piece would cross a nearer contour.
    "park-city-mountain-resort": 4,
    # Breckenridge. Same 4-sample join, except where that piece would cross
    # a nearer contour (HORIZON_RELEASE_NO_CROSS).
    "breckenridge": 4,
    # Lake Louise. Same 4-sample join on both views, except where that piece
    # would cross a nearer contour (HORIZON_RELEASE_NO_CROSS).
    "lake-louise-ski-area": 4,
    # Mammoth Mountain. A dip shorter than 4 samples is drawn back, same as
    # the default, except where that piece would cross a nearer contour.
    "mammoth-mountain": 4,
    # Palisades Tahoe (Olympic Valley). A dip shorter than 4 samples is
    # drawn back, same as the default, except where that piece would
    # cross a nearer contour.
    "palisades-tahoe-olympic-valley": 4,
    # Killington. A dip shorter than 4 samples is drawn back, same as
    # the default, except where that piece would cross a nearer contour.
    "killington-resort": 4,
    # Keystone. A dip shorter than 4 samples is drawn back, same as the
    # default, except where that piece would cross a nearer contour.
    "keystone": 4,
    # Beaver Creek. A dip shorter than 4 samples is drawn back, same as
    # the default, except where that piece would cross a nearer contour.
    "beaver-creek": 4,
    # ridge clip (Stevens Pass no-cross tests), tol 3.5 min_run 28, job 20261116sun
    "banff-sunshine-village": 28,
    # ridge clip (Stevens Pass no-cross tests), job 20261116jh
    "jackson-hole-mountain-resort": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261116cu
    "copper-mountain": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261116bw
    "big-white-ski-resort": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261116asp
    "aspen-snowmass": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261116tel
    "telluride-ski-area": 4,
    # Sun Peaks. Same 4-sample join the sheet already uses. A short dip in
    # the top half stays hidden only when it would cross a nearer contour.
    # Job 20261116spc.
    "sun-peaks-resort": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261116sto
    "stowe-mountain-resort": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261116rev
    "revelstoke-mountain-resort": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261116sgl
    "sugarloaf": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261118wfr
    "whitefish-mountain-resort": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261118tbl
    "timberline-lodge-ski-area": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261118pdz5
    "powder-mountain-ski-resort": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261118pg180
    "purgatory-resort": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261118bbr
    "bridger-bowl": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261120dvrc
    "deer-valley-resort": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261122vrc
    "vail": 4,
    # ridge clip (Stevens Pass no-cross tests), job 20261122bsrc
    "big-sky-resort": 4,
    # Attitash peaks. Same 4-sample join as the 1 px pass. A short dip
    # stays hidden when it would cross a nearer contour
    # (HORIZON_RELEASE_NO_CROSS), so the summit cutout is not drawn back.
    "attitash-mountain-resort": 4,
    # Smugglers' Notch peaks. Same 4-sample join as the 1 px pass. A short
    # dip stays hidden when it would cross a nearer contour
    # (HORIZON_RELEASE_NO_CROSS), so the summit cutout is not drawn back.
    "smugglers-notch-resort": 4,
}
# Screen bands where the floating horizon may hide a sample. y grows
# downward, x grows to the right. A sample outside the band stays drawn
# and can still raise the crest. Hills not listed hide across the sheet.
# Front and back sheets use the hill name, without the -front / -back suffix.
HORIZON_REGION = {
    "castle-mountain-resort": {
        "y": ((-400.0, 1000.0 / 3.0), (2000.0 / 3.0, 1400.0)),
    },
    "apex-mountain-resort": {
        "y": ((2000.0 / 3.0, 1400.0),),
    },
    # Whistler XC. Bottom third only, same band as Apex.
    "whistler-cross-country-connection": {
        "y": ((2000.0 / 3.0, 1400.0),),
    },
    # Revelstoke. Top half, full width, and the bottom-left corner.
    # 1 px / 4-sample clip, job 20261116rev. Elsewhere the skyline test stays.
    "revelstoke-mountain-resort": {
        "boxes": (
            {"y": ((-400.0, 500.0),)},
            {
                "x": ((-400.0, 1000.0 / 3.0),),
                "y": ((2000.0 / 3.0, 1400.0),),
            },
        ),
    },
    # Harper. Top-right corner only, same band as Revelstoke.
    "harper-mountain": {
        "x": ((1000.0 * 2.0 / 3.0, 1400.0),),
        "y": ((-400.0, 1000.0 / 3.0),),
    },
    "mount-washington-alpine-resort": {
        "x": ((1000.0 * 2.0 / 3.0, 1400.0),),
    },
    # Top third, which includes the thin line on the top edge and the
    # top-right corner. The slopes under that band are not tested.
    "red-mountain-resort": {
        "y": ((-400.0, 1000.0 / 3.0),),
    },

    # Mt Baker at facing 221.3. Left side, top and bottom corners only.
    # The middle of the sheet stays on the skyline test.
    "mt-baker": {
        "x": ((-400.0, 420.0),),
        "y": ((-400.0, 350.0), (650.0, 1400.0)),
    },
    # Bogus Basin. Top half only (y grows downward). Back slopes through
    # nearer ridges were stacking on the upper sheet; lower slopes stay on
    # the skyline test (Red Mountain top-third pattern).
    "bogus-basin-mountain-recreation-area": {
        "y": ((-400.0, 500.0),),
    },

    # Aspen Snowmass, light touch. Top and bottom thirds only, from the
    # crossing-location report (merged top-left/ridge/right and
    # bottom-left/centre/right). The mid-sheet stays on the ordinary
    # skyline test so nearer slopes are not cropped.
    "aspen-snowmass": {
        "y": ((-400.0, 1000.0 / 3.0), (2000.0 / 3.0, 1400.0)),
    },
    # Telluride at facing 150.08, light touch. Top and bottom thirds only,
    # from the crossing-location report (merged top-left/ridge/right and
    # bottom-left/centre/right). The mid-sheet stays on the ordinary
    # skyline test so nearer slopes are not cropped.
    "telluride-ski-area": {
        "y": ((-400.0, 1000.0 / 3.0), (2000.0 / 3.0, 1400.0)),
    },
    # Sun Peaks. Top half, full width. This box does not turn the horizon
    # off below it: the 1 px pass still covers the sheet. It limits the
    # no-cross tests (HORIZON_NOCROSS_ONLY) so only real crossings in this
    # band are clipped. The bottom half stays as drawn. Job 20261116spc.
    "sun-peaks-resort": {
        "y": ((-400.0, 500.0),),
    },
    # Stowe. Top third, full width. This box does not turn the horizon
    # off below it: the 1 px pass still covers the sheet. It limits the
    # no-cross tests (HORIZON_NOCROSS_ONLY) so only real crossings in this
    # band are clipped. The lower two-thirds stay as drawn. Job 20261116sto.
    "stowe-mountain-resort": {
        "y": ((-400.0, 1000.0 / 3.0),),
    },
    # Fernie, light touch. Top third only, full width. The 1 px pass
    # hides only here. The lower two-thirds keep the published 3.0 px
    # / 70-sample pass (HORIZON_KEEP). No-cross tests use this same
    # box (HORIZON_CLIP_REGION). Job 20261116fer.
    "fernie-alpine-resort": {
        "y": ((-400.0, 1000.0 / 3.0),),
    },
    # Sugarloaf. Top-left corner only. The 1 px horizon still covers the
    # whole sheet, which is how this hill is drawn today. This box limits
    # the no-cross tests (HORIZON_NOCROSS_ONLY) so only real crossings in
    # the corner are clipped. x and y both apply. Job 20261116sgl.
    "sugarloaf": {
        "x": ((-400.0, 1000.0 / 3.0),),
        "y": ((-400.0, 1000.0 / 3.0),),
    },
}
# Hills whose HORIZON_REGION limits the no-cross tests only. The floating
# horizon still hides across the whole sheet, which is how these hills
# were drawn before the clip.
HORIZON_NOCROSS_ONLY = {"sun-peaks-resort", "stowe-mountain-resort", "sugarloaf"}
# Hide and no-cross tests both stay inside HORIZON_REGION. Unlike
# HORIZON_NOCROSS_ONLY, the floating horizon does not run sheet-wide.
HORIZON_NOCROSS_IN_REGION = {"revelstoke-mountain-resort"}


# Published pass that still runs on the whole sheet before a region-limited
# clip. Points outside the clip region are locked back to this pass.
HORIZON_KEEP = {
    # Fernie below the top third: 3.0 px, 70 samples, the pass this hill
    # had before the 20261116fer top-third clip.
    "fernie-alpine-resort": (3.0, 70),
}
# No-cross tests follow HORIZON_REGION, and the floating horizon named in
# FLOATING_HORIZON does too. HORIZON_NOCROSS_ONLY is the other way around:
# a sheet-wide horizon with regional no-cross tests.
HORIZON_CLIP_REGION = {"fernie-alpine-resort"}


def horizon_key(slug):
    """Hill name for a frontal sheet. Front and back share the hill's pass."""
    for suffix in ("-front", "-back"):
        if slug.endswith(suffix):
            base = slug[: -len(suffix)]
            if hand_tuned_horizon(base):
                return base
    return slug


# Mt. Bachelor, facing 187.9. The left side of the sheet is the east flank,
# a very gentle tangent up to the summit tip. The skyline test treats that
# slope as behind the crest (terrain a short step in front still sits above
# it on screen), so every contour from about 2300 m to the summit is dropped
# and the upper-left of the cone is blank. Points in this band stay drawn.
# The rest of the sheet keeps the usual hide. Screen y grows downward.
BACHELOR_FLANK = {"x": (260.0, 530.0), "y": (140.0, 270.0)}


def bachelor_flank(px, py):
    band = BACHELOR_FLANK
    return band["x"][0] <= px <= band["x"][1] and band["y"][0] <= py <= band["y"][1]


def _in_horizon_box(px, py, box):
    """True when (px, py) is inside this x/y band. A missing axis is open."""
    xs = box.get("x")
    ys = box.get("y")
    if xs and not any(lo <= px <= hi for lo, hi in xs):
        return False
    if ys and not any(lo <= py <= hi for lo, hi in ys):
        return False
    return True


def horizon_hides(slug, px, py):
    """True when this screen point is inside the hill's floating-horizon band.

    A region is one x/y band, or a union of bands under "boxes". Each box
    uses the same x/y test. A sample outside every box stays drawn.
    """
    if horizon_key(slug) == "mt-bachelor" and bachelor_flank(px, py):
        return False
    region = HORIZON_REGION.get(horizon_key(slug))
    if not region:
        return True
    boxes = region.get("boxes")
    if boxes:
        return any(_in_horizon_box(px, py, box) for box in boxes)
    return _in_horizon_box(px, py, region)
# Path length, in px. Samples sit about 5 px apart, so a 3 px hold never
# contains a whole skyline flicker. 12 px is the short gap or speck we
# refuse to toggle; a longer hidden run still ends in one place.
MIN_RUN = 12.0
# Pixels. Mt. Bachelor's peak and the left-middle ridge graze the skyline
# for short stretches and break. A longer hold joins those dips into one
# stroke. A real occluded run is longer and still ends where it goes
# behind the slope. Runs and lifts keep MIN_RUN. Other hills do too.
CONTOUR_HOLD = {
    # Bachelor. 40 px still left medium gaps. 100 px joins those grazes.
    "mt-bachelor": 100.0,
    # Revelstoke. Keeps the top-left ridge line one stroke between real hides.
    "revelstoke-mountain-resort": 60.0,
    # Fernie. 60 px pulls the upper ridge back into one stroke. The tight
    # pass on that ridge stays loose enough that the crest does not gap.
    "fernie-alpine-resort": 60.0,
    # Heavenly. The skyline was nicking the contours on every ridge.
    # 869 hidden runs, median 5 px, and the 12 px hold left 746 strokes.
    # 60 px joins those grazes into one line. A longer hide is a real
    # ridge and still ends the stroke. Runs and lifts stay on MIN_RUN.
    "heavenly-mountain-resort": 60.0,
    # Whistler XC. Same 60 px hold as Heavenly/Revelstoke: short grazes in
    # the bottom third join into one line after the floating-horizon pass.
    "whistler-cross-country-connection": 60.0,
    # Whistler bird's-eye. The top-right ridges and the centre-left ridge
    # were broken by short skyline grazes, not by missing elevation: with
    # occlusion off every line there runs unbroken. 100 px alone (#314)
    # joined them but drew back faces across the ridges, so CONTOUR_NO_CROSS
    # refuses any join that would cross a drawn contour, and Whistler's
    # HORIZON_MIN_RUN 80 release was dropped for the same reason.
    "whistler-blackcomb": 100.0,
    # Mt Baker. Top elevation lines were broken by short skyline grazes
    # (Heavenly / Fernie / Revelstoke 60 px pattern). Joins those grazes
    # into continuous strokes; longer hides stay real ridge gaps.
    "mt-baker": 60.0,
}
# Shortest stroke to draw, when that should not be the hold above.
# Bachelor still joins skyline grazes at 100 px. That same number was also
# the shortest stroke kept, so the summit ring — a closed 20 m loop about
# 76 px around the tip — never reached the sheet. The join stays 100.
# A real ring is drawn at the same 12 px floor as every other hill.
CONTOUR_DRAW = {
    # Sunshine. Drops specks under 25 px left by the 1 px horizon.
    "banff-sunshine-village": 25.0,
    # Alta. Same floor after its 1 px horizon.
    "alta-ski-area": 25.0,
    "mt-bachelor": MIN_RUN,
    # Whistler keeps the 12 px floor so small rings still draw.
    "whistler-blackcomb": MIN_RUN,
}
# Bird's-eye only. Shortest visible contour piece the hold may hide, px.
# Bachelor's 100 px hold joins skyline grazes, but the same hold also
# hid every visible piece shorter than 100 px. Near the summit the top
# five contours alternate short drawn and short hidden pieces, so the
# hold wiped out about half of what was actually in view and left blank
# gaps under the peak. With this set, the hold still fills gaps under
# 100 px, and a drawn piece of 12 px or more stays drawn.
# Bird's-eye only. Px. After the floating horizon, a hidden gap up to
# this long is drawn again only when it would cross no drawn contour.
# See join_clear_gaps.
CONTOUR_CLEAR_JOIN = {
    # Sunshine replaces its old 100 px blind hold, which redrew hidden
    # stretches straight through the bottom and top ridges.
    "banff-sunshine-village": 400.0,
    # Alta. Same rule: a hidden gap is redrawn only where nothing is crossed.
    "alta-ski-area": 400.0,
    # Sun Valley. A hidden graze up to 200 px is drawn again when it crosses
    # no contour, so the 2 px horizon does not break the open slopes.
    "sun-valley-bald-mountain": 200.0,
}
# Bird's-eye runs. Px under the crest of the drawn contours nearer than a
# run sample. Past that the sample counts as behind a ridge and draws at
# the hill's ridge_fade opacity; nothing is deleted. The 40 m skyline test
# misses a low ridge close in front of a run.
RUN_CONTOUR_HORIZON = {
    # Sunshine. The green run at the bottom left passes behind a low ridge.
    "banff-sunshine-village": 1.0,
}
LAST_CONTOUR_CHUNKS = []


class ContourCrest:
    """Screen crest of drawn contour samples, snapshotted every 6 m of depth."""

    def __init__(self, chunks, col_of, step=6.0):
        self.col_of = col_of
        cols = col_of(1e9) + 1
        pts = []
        for chunk in chunks:
            for k, (px, py, yr, hide) in enumerate(chunk):
                if hide:
                    continue
                prev = chunk[k - 1] if k and not chunk[k - 1][3] else None
                pts.append((yr, px, py, prev))
        pts.sort(key=lambda t: t[0])
        horizon = [1e9] * cols
        self.keys = []
        self.snaps = []
        self.step = step
        cur = None

        def paint(px, py):
            c = col_of(px)
            if py < horizon[c]:
                horizon[c] = py

        for yr, ax, ay, prev in pts:
            key = int(yr // step)
            if key != cur:
                self.keys.append(key * step)
                self.snaps.append(horizon[:])
                cur = key
            paint(ax, ay)
            if prev is not None and math.hypot(prev[0] - ax, prev[1] - ay) <= 26.0:
                n = max(1, abs(col_of(prev[0]) - col_of(ax)))
                for k in range(1, n):
                    t = k / n
                    paint(ax + (prev[0] - ax) * t, ay + (prev[1] - ay) * t)

    def hides(self, px, py, yr, tol):
        # Contours at least one depth step nearer than this point.
        idx = bisect.bisect_right(self.keys, yr - self.step) - 1
        if idx < 0:
            return False
        crest = self.snaps[idx]
        c = self.col_of(px)
        for j in (c - 1, c, c + 1):
            if 0 <= j < len(crest) and crest[j] < 1e8 and py > crest[j] + tol:
                return True
        return False
CONTOUR_KEEP = {
    "mt-bachelor": MIN_RUN,
    # Whistler has the same 100 px hold, so the same keep: a drawn
    # piece of 12 px or more stays drawn.
    "whistler-blackcomb": MIN_RUN,
    # Alta. A drawn piece of 12 px or more stays drawn.
    "alta-ski-area": MIN_RUN,
}
# Bird's-eye only. A gap the CONTOUR_HOLD would fill stays hidden when
# the bridged piece would cross a contour the 12 px pass draws, which is
# a back face showing through a ridge. Whistler's 100 px hold joined
# the top-right and centre-left ridges but drew back faces across them.
CONTOUR_NO_CROSS = {"whistler-blackcomb", "alta-ski-area", "stevens-pass", "park-city-mountain-resort", "breckenridge", "lake-louise-ski-area", "mammoth-mountain", "palisades-tahoe-olympic-valley", "killington-resort", "keystone", "beaver-creek", "banff-sunshine-village", "jackson-hole-mountain-resort", "copper-mountain", "big-white-ski-resort", "aspen-snowmass", "telluride-ski-area", "sun-peaks-resort", "stowe-mountain-resort", "revelstoke-mountain-resort", "fernie-alpine-resort", "sugarloaf", "whitefish-mountain-resort", "timberline-lodge-ski-area", "powder-mountain-ski-resort", "purgatory-resort", "bridger-bowl", "whitewater-ski-resort", "deer-valley-resort", "vail", "big-sky-resort", "lost-trail", "mission-ridge-2", "attitash-mountain-resort", "solitude-mountain-resort", "smugglers-notch-resort"}
# Base hold for the no-cross test. 0 means the raw hidden samples, so the
# ordinary 12 px hold is tested, not only a longer hold. Per hill only.
CONTOUR_NO_CROSS_BASE = {"stevens-pass": 0, "park-city-mountain-resort": 0, "breckenridge": 0, "lake-louise-ski-area": 0, "mammoth-mountain": 0, "palisades-tahoe-olympic-valley": 0, "killington-resort": 0, "keystone": 0, "beaver-creek": 0, "banff-sunshine-village": 0, "jackson-hole-mountain-resort": 0, "copper-mountain": 0, "big-white-ski-resort": 0, "aspen-snowmass": 0, "telluride-ski-area": 0, "sun-peaks-resort": 0, "stowe-mountain-resort": 0, "revelstoke-mountain-resort": 0, "fernie-alpine-resort": 0, "sugarloaf": 0, "whitefish-mountain-resort": 0, "timberline-lodge-ski-area": 0, "powder-mountain-ski-resort": 0, "purgatory-resort": 0, "bridger-bowl": 0, "whitewater-ski-resort": 0, "deer-valley-resort": 0, "vail": 0, "big-sky-resort": 0, "lost-trail": 0, "mission-ridge-2": 0, "attitash-mountain-resort": 0, "solitude-mountain-resort": 0, "smugglers-notch-resort": 0}
# The 4-sample dip join draws a short hidden run back even when that piece
# crosses a nearer contour. These hills skip that release. Per hill only.
HORIZON_RELEASE_NO_CROSS = {"stevens-pass", "park-city-mountain-resort", "breckenridge", "lake-louise-ski-area", "mammoth-mountain", "palisades-tahoe-olympic-valley", "killington-resort", "keystone", "beaver-creek", "banff-sunshine-village", "jackson-hole-mountain-resort", "copper-mountain", "big-white-ski-resort", "aspen-snowmass", "telluride-ski-area", "sun-peaks-resort", "stowe-mountain-resort", "revelstoke-mountain-resort", "fernie-alpine-resort", "sugarloaf", "whitefish-mountain-resort", "timberline-lodge-ski-area", "powder-mountain-ski-resort", "purgatory-resort", "bridger-bowl", "whitewater-ski-resort", "deer-valley-resort", "vail", "big-sky-resort", "lost-trail", "mission-ridge-2", "attitash-mountain-resort", "solitude-mountain-resort", "smugglers-notch-resort"}
# Default bird's-eye contour pass for a hill with no hand-tuned horizon
# entry. 1.0 px is the same tolerance Baker, Harper, Bogus, Sunshine and
# Alta use to hide a back face behind a nearer ridge. A dip shorter than
# 4 samples stays drawn, the same gap-joining those 1 px sheets use, so
# the hide does not break a facing contour into dashes. The 12 px
# CONTOUR_HOLD (MIN_RUN) still joins anything shorter after that.
# Runs and lifts do not use this pass.
DEFAULT_FLOATING_HORIZON = 1.0
DEFAULT_HORIZON_MIN_RUN = 4


def hand_tuned_horizon(slug):
    """True when this hill already sets its own hide-behind-ridges pass.

    Those entries stay exactly as written. The default 1 px pass fills in
    only a hill that has none of them.
    """
    key = slug
    return (
        key in FLOATING_HORIZON
        or key in HORIZON_MIN_RUN
        or key in HORIZON_REGION
        or key in CONTOUR_HOLD
        or key in CONTOUR_NO_CROSS
        or key in CONTOUR_TIGHT
        or key in CONTOUR_CLEAR_JOIN
        or key in CONTOUR_DRAW
        or key in CONTOUR_KEEP
        or key in CONTOUR_NO_CROSS_BASE
        or key in HORIZON_RELEASE_NO_CROSS
    )


def floating_horizon_for(slug):
    """Tolerance and min-run for this sheet's contour floating horizon.

    A hand-tuned hill keeps its own numbers, including a missing min-run.
    Every other bird's-eye uses 1.0 px and the 4-sample gap join.
    """
    key = horizon_key(slug)
    if hand_tuned_horizon(key):
        return FLOATING_HORIZON.get(key), HORIZON_MIN_RUN.get(key)
    return DEFAULT_FLOATING_HORIZON, DEFAULT_HORIZON_MIN_RUN
# A stricter floating horizon inside one screen band, applied before the
# sheet-wide pass. y grows downward. Fernie's top third and Revelstoke's
# top-left ridge were drawing the far slope through the crest. The later
# pass does not put these marks back.
CONTOUR_TIGHT = {
    # Fernie upper ridge. 1.2 px / 12 samples left gaps along the crest.
    # 2.2 px / 28 samples pulls those contours back in without stacking
    # the back bowl.
    "fernie-alpine-resort": {
        "tol": 2.2,
        "min_run": 28,
        "y": (-400.0, 420.0),
    },
    "revelstoke-mountain-resort": {
        "tol": 1.2,
        "min_run": 12,
        "x": (-400.0, 550.0),
        "y": (-400.0, 420.0),
    },
    # Marmot. Summit crest, full width, and the top-left corner under it.
    # The rest of the sheet stays at 4.5 px.
    "marmot-basin": {
        "tol": 2.2,
        "min_run": 16,
        "regions": (
            {"y": (-400.0, 200.0)},
            {"x": (-400.0, 500.0), "y": (-400.0, 380.0)},
        ),
    },
    # Castle. Bottom third only, tighter than the 3.0 px pass. The top
    # third stays at 3.0 and the middle ski area stays drawn.
    "castle-mountain-resort": {
        "tol": 1.5,
        "min_run": 12,
        "y": (2000.0 / 3.0, 1400.0),
    },
    # Harper. Top-right crest: pull back faces off the near ridge there.
    "harper-mountain": {
        "tol": 1.2,
        "min_run": 12,
        "x": (1000.0 * 2.0 / 3.0, 1400.0),
        "y": (-400.0, 1000.0 / 3.0),
    },
    # Sasquatch. Top-left quadrant only. The 1 px / 4-sample pass left the
    # clip a little off that ridge: hidden pieces stopped short of the crest
    # or ran past it. 0.4 px and a 2-sample dip sit the hide on the ridge.
    # The rest of the sheet stays at 1.0 px / 4 samples.
    "sasquatch-mountain-resort": {
        "tol": 0.4,
        "min_run": 2,
        "x": (-400.0, 500.0),
        "y": (-400.0, 500.0),
    },
    # Lost Trail. The default 1.0 px / 4-sample floating horizon chopped
    # the background ridges into short dashes and left a gap under the
    # tree line. 2.2 px / 28 samples, the Fernie crest pair, sits the
    # clip on the ridge for the whole sheet. A short dip that would cross
    # a nearer contour stays hidden. Facing, frame and the skyline margin
    # stay as they are. This entry replaces the default pass (the hill is
    # then hand-tuned, so the 1.0 px pass does not run).
    "lost-trail": {
        "tol": 2.2,
        "min_run": 28,
        "release_no_cross": True,
    },
    # Mission Ridge, Washington only. The default 1.0 px / 4-sample
    # horizon chopped the far ridges. 2.2 px / 28 samples, the same pair
    # as Lost Trail and Attitash, sits the clip on the skyline. A short
    # dip that would cross a nearer contour stays hidden. Facing stays
    # 211.5. The tree wash is not rebuilt. Job 20261213mr2rc.
    "mission-ridge-2": {
        "tol": 2.2,
        "min_run": 28,
        "release_no_cross": True,
    },
    # Solitude. Same sheet-wide pair as Lost Trail and Attitash: 2.2 px
    # and a 28-sample hide sit the clip on the far ridge. A short dip that
    # would cross a nearer contour stays hidden. The tree wash is not
    # rebuilt. Facing stays 207.7. Job 20261213solr.
    "solitude-mountain-resort": {
        "tol": 2.2,
        "min_run": 28,
        "release_no_cross": True,
    },
}
# Runs only, and only where a hill asks. Tol is pixels below a nearer
# skyline. A marked stretch shorter than min_run samples stays solid.
# 1.2 px and 12 samples is the strict pair: a run behind the ridge fades
# at 10% instead of cutting through solid. The usual skyline test still
# runs everywhere else.
RUN_HORIZON = {
    "fernie-alpine-resort": {
        "tol": 1.2,
        "min_run": 12,
        "y": (-400.0, 420.0),
    },
    # Whole sheet. A run behind a ridge fades at 10% everywhere, not only
    # the top-left corner.
    "revelstoke-mountain-resort": {
        "tol": 1.2,
        "min_run": 10,
    },
}
# Runs only, and only where a hill asks. The column skyline misses a run
# drawn across a ridge face when that face is not the highest sample in
# the column. A sample this many metres behind the nearest terrain in its
# screen cell fades at the hill's ridge_fade. The 12 px hold still joins
# a shorter graze, so a facing run is not cut into dashes.
RUN_DEPTH = {
    # Sun Valley. The blue run on the upper mountain, just under the crest
    # and left of centre, crosses a ridge at full strength (about 100 m
    # behind the face). 40 m also faded runs that only graze a steep
    # slope. 90 m keeps those solid and still fades the ridge crossing.
    "sun-valley-bald-mountain": {
        "cell": 4.0,
        "reach": 8.0,
        "tol": 90.0,
    },
}
LIFT_CLEAR = 12.0
# Runs clear the contour ink, and stay under the lifts.
RUN_CLEAR = 7.0
CONTOUR_M = 20
# Bird's-eye contour interval per hill. Sun Peaks (lines packed about twice
# a typical hill's density) draws at 100 m; Mt Seymour draws at 40 m. They drew far
# more lines than a typical sheet, so their ridges read as thick, merged ink.
CONTOUR_M_HILL = {}  # Sun Peaks and Mt Seymour back on the default spacing (reverted)
# Was 0.85. About 22% thinner, every contour including the 100 m steps.
# Runs stay 2.2 and lifts stay 1.7, unless the contour field is spread out.
CONTOUR_W = 0.66
LIFT_W = 1.7
# Site-wide standing rule. A bird's eye with this many contour polylines
# or more is spread out. Its runs and lifts draw at 62% of the defaults:
# run 1.36 (of 2.2), lift 1.05 (of 1.7). Colour, dash, and the line-only
# drawing stay put.
CONTOUR_THIN_CUTOFF = 1400
RUN_W_THIN = 1.36
LIFT_W_THIN = 1.05
COLS = 110
ROWS = 72
# facing: look azimuth, degrees clockwise from north. 0 is due north.
# elevation: camera degrees above the horizon. pitch = 90 - elevation
# is the tilt up from a flat plan (0 top-down, 90 a pure side view).
# Grass Mountain's elevation 73 is the previous pitch of 17, unchanged.
# Not passed through orient(), which would flip a hand-set facing 180°.
# Sun azimuth is clockwise from north, the direction the light comes from.
# Left unset, it sits 135° counter-clockwise of the camera facing: the
# viewer's upper left. Elevation is degrees above the horizon. Intensity
# scales the directional term. Ambient is the floor, so a shaded face
# stays grey. Grass has no bird's-eye sun; it is not re-rendered.
# SHADE_MODE "off" draws lines only and is the default for every hill.
# "soft" is the pre-q look: ambient is divided back out, grey 156-250.
# "contrast" is the q mapping: ambient 0.20, intensity 0.80, gamma 0.50,
# grey 136-252, ambient left in the tone. A hill's sun.shade overrides this.
SHADE_MODE = "off"
SUN_OFFSET_CCW = 135.0
SUN_ELEVATION = 40.0
SUN_INTENSITY = 0.50
SUN_AMBIENT = 0.35
CONTRAST_AMBIENT = 0.20
CONTRAST_INTENSITY = 0.80
CONTRAST_GAMMA = 0.50
CONTRAST_GREY_LO = 136
CONTRAST_GREY_HI = 252
SOFT_GREY_LO = 156
SOFT_GREY_HI = 250
CAMERAS = {
    # Cypress only. 0 looks due north. 45.0 is 45° further, which turns
    # the drawing 45° counter-clockwise on screen. 45.0 is 20° more than
    # 25.0, another 20° counter-clockwise. 355.0 is 50° less than 45.0,
    # which turns the drawing 50° clockwise; the plan view is turned to match.
    # Cypress only. Zoomed out x1.06 from the published sheet (2026-11-10):
    # frame_scale 1/1.06 pulls the bird's-eye back 6% around the centre.
    # Facing stays locked at 330.0. Plan view is unchanged.
    # job 20261123cycw25: facing 330.0 -> 305.0
    # job 20261123cye25b: elevation 15.0 -> 25.0 (10° steeper, more top-down; facing stays 305.0, frame_scale stays 0.943)
    "cypress-mountain": {
        # 315: another 40 degrees clockwise from 355 (was 45, then 355). Plan turned to match.
        "facing": 305.0,
        "elevation": 25.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        "frame_scale": 0.943,
    },
    # Grouse only. 0.95 pulls the sheet back 5% around the centre.
    # The automatic camera stays.
    "grouse-mountain": {
        "frame_scale": 0.95,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    "mt-seymour": {
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    "grass-mountain": {"facing": 0.0, "elevation": 73.0, "depth_scale": 1.0},
    # Banff only. Automatic facing was 311.9. 41.9 is 90° further clockwise,
    # which turns the bird's-eye drawing 90° counter-clockwise. 1.9 is 40°
    # less than 41.9, which turns the drawing 40° clockwise on screen.
    # 131.9 is half a turn from the automatic 311.9: the camera stands at the
    # Bourgeau base (north-west, lowest) and looks uphill to the summits
    # (lifts climb toward ~130). 146.9 is 15° further clockwise, which
    # turns that drawing 15° counter-clockwise on screen. Edit this number.
    # job 20261124bnf10: elevation 15.0 -> 5.0 (10° flatter, more side-on; facing stays 146.9; ridge_fade, run_width, lift_width and ridge-clip tables stay as published)
    # job 20261124bnf25: elevation 5.0 -> 25.0 (20° steeper, more top-down; facing stays 146.9; ridge_fade, run_width, lift_width and ridge-clip tables stay as published)
    # job 20261124bnf20: elevation 25.0 -> 20.0 (5° flatter than the 25° sheet, pitch 70; facing stays 146.9; no frame_scale, auto-fit stays; ridge_fade, run_width, lift_width and ridge-clip tables stay as published)
    # job 20261124bnfz10: frame_scale 1.0 -> 0.9
    "banff-sunshine-village": {
        "facing": 146.9,
        "elevation": 20.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
        # Run and lift strokes are 22% under the defaults (2.2 and 1.7).
        "run_width": 1.716,
        "lift_width": 1.33,
        "frame_scale": 0.9,
    },
    # Mt Norquay only. Automatic facing was 68.6. 248.6 was 180° further,
    # which turns the bird's-eye drawing upside down. 238.6 is 10° less
    # than that, which turns the drawing 10° clockwise on screen.
    # Runs behind a ridge fade at 10%, as on Revelstoke. The crowded back
    # ridges are thinned by the 3.0 px skyline pass in HORIZON_TOL.
    "mt-norquay": {
        # 268.6: 30 degrees counter-clockwise from 238.6. Plan turned to match.
        "facing": 268.6,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        "ridge_fade": 0.10,
    },
    # Mount Washington only. Automatic facing 217.2 is kept by orient() and
    # shows the north side. Black runs cluster north of centre (bearing
    # 10.6°). Green and blue runs cluster south (bearing 186.7°). Front
    # looks from that south side back toward the hill. Back looks from the
    # north side. Front 26.7 is 20° more than 6.7, which turns the front
    # drawing 20° counter-clockwise; the plan view is turned to match.
    # 46.7 is another 20° more, a further 20° counter-clockwise (Nov 4);
    # the plan view is turned to match.
    # Edit these numbers. A second entry is enough for the page
    # to offer Front / Back.
    "mount-washington-alpine-resort": {
        "views": {"front": 46.7, "back": 190.6},
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        # Draws both views smaller inside the frame. Same line weight.
        "frame_scale": 0.92,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Lake Louise only. Front faces the main run mass (west of centre) from
    # the WSW. Back faces the Larch / Paradise / Ptarmigan / Saddleback bowls
    # (east of centre) from the ENE. Same Front / Back toggle as Washington.
    # Front was 47.9. 17.9 is 30° less, which turns the front drawing 30°
    # clockwise. Back stays 247.9. The plan is turned the same 30° clockwise,
    # from -47.9 to -17.9. Edit these numbers.
    "lake-louise-ski-area": {
        "views": {"front": 17.9, "back": 247.9},
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
        # Published widths, locked so a denser contour count cannot thin them.
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Fortress Mountain only. The automatic render faced 257.1 and orient()
    # kept it. 232.1 was 25° less. 207.1 is another 25° less, which turns
    # the bird's-eye drawing a further 25° clockwise. Edit this number.
    "fortress-mountain-resort": {
        "facing": 207.1,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    # Purden / Mount Cain / Harper: lock the published automatic facing so
    # a wider DEM_PAD cannot flip orient() (Nov 5 tree-corner fix).
    "purden-ski-village": {
        "facing": 144.8,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    "mount-cain-alpine-park": {
        "facing": 40.6,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    "harper-mountain": {
        "facing": 143.2,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Hallis Lake only. Plan/bird's-eye were at facing 266.6. 71.6 is 165°
    # further (266.6+165), which turns the drawing 165° counter-clockwise;
    # the plan view is turned to match (Nov 5).
    "hallis-lake-ski-trails": {
        "facing": 71.6,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Nipika only. Automatic bird's-eye facing was 47.7. 67.7 is 20° further,
    # which turns that drawing 20° counter-clockwise (Nov 5). Plan is turned
    # separately 50° clockwise (facing 310.0) and is not locked to this.
    # Run and lift weights stay the published 2.2 / 1.7 when the wider DEM
    # adds contours.
    "nipika": {
        "facing": 67.7,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "run_width": 2.2,
        "lift_width": 1.7,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Caledonia Nordic only. The automatic render faced 7.6 (the 187.6
    # guess, flipped by orient()). 187.6 is 180° further and turns that
    # bird's-eye drawing upside down. Plan was still at 0; turned to 187.6
    # so plan matches bird's-eye (Nov 5). Edit this number.
    "caledonia-nordic-ski-center": {
        "facing": 187.6,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # North Star Hill only. Automatic facing was 319.2 and orient() kept it.
    # 294.2 is 25° less, which turns the bird's-eye drawing 25° clockwise
    # (Nov 5). Plan was turned separately 35° clockwise (319.25 -> 284.25).
    # Edit this number.
    "unnamed-hill-21": {
        "facing": 294.2,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Camrose Nordic only. The automatic render faced 291.2 (the 111.2
    # guess, flipped by orient()). Locking 111.2 turns that drawing
    # upside down. Edit this number.
    "camrose-nordic-centre": {
        "facing": 111.2,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Big Sky Resort only. The automatic render faced 60.5 (the 240.5
    # guess, flipped by orient()). 240.5 is 180° further and turns that
    # bird's-eye drawing upside down. 275.5 is 35° further (240.5+35),
    # which turns the drawing 35° counter-clockwise. The plan view is
    # turned to match. Facing is locked so a wider DEM_PAD cannot nudge
    # orient(). Edit this number.
    # job 20261116bs30: facing 275.5 -> 305.5
    "big-sky-resort": {
        "facing": 305.5,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Published sheet uses the site defaults (2.2 / 1.7). Lock them so a
        # dense contour count cannot thin the strokes on this rebuild.
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Kirkwood only. The automatic render faced 30.8 (the 210.8
    # guess, flipped by orient()). 210.8 is 180° further and turns that
    # bird's-eye drawing upside down. The summit sits outside the run
    # window on the camera side; the sheet still frames the runs, same
    # as the other US hills. Edit this number.
    "kirkwood-mountain-resort": {
        "facing": 210.8,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Mt. Hood Skibowl only. The automatic render faced 26.5 (the 206.5
    # guess, flipped by orient()). 106.5 is 80° further and turns that
    # bird's-eye drawing. The sheet still frames the runs. Edit this number.
    "mt-hood-skibowl": {
        "facing": 106.5,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Mt. Bachelor only. The automatic render faced 7.9 (the 187.9
    # guess, flipped by orient()). 187.9 is 180° further and turns that
    # bird's-eye drawing upside down. Edit this number.
    "mt-bachelor": {
        "facing": 187.9,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    # Sasquatch only. The automatic render faced 138.1. 318.1 is 180°
    # further and turns the bird's-eye drawing upside down; the plan view
    # is turned to match. Edit this number.
    "sasquatch-mountain-resort": {
        "facing": 318.1,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    # Mount Rose Ski Tahoe only. The automatic render faced 18.8 (the 198.8
    # guess, flipped by orient()). 198.8 is 180° further and turns that
    # bird's-eye drawing upside down. Edit this number.
    # Mount Rose Ski Tahoe only. Zoomed out x1.15 from the published sheet
    # (2026-11-05): frame_scale 1/1.15 pulls the bird's-eye back 15% around
    # the centre. Facing stays locked at 198.8 (180° from automatic 18.8)
    # so a wider DEM_PAD cannot nudge orient(). Plan zoom is separate
    # (hill-index bounds x1.10).
    "mount-rose-ski-tahoe": {
        "facing": 198.8,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        "frame_scale": 0.870,
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    # Holiday Valley (NY). Lock the pre-pad automatic camera (211.7) so a
    # wider DEM_PAD cannot flip orient() (Nov 5 tree-corner fix).
    "holiday-valley": {
        "facing": 211.7,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        "ridge_fade": 0.10,
    },
    # Camelback Mountain Resort (PA). Lock the pre-pad automatic camera
    # (184.7) so a wider DEM_PAD cannot flip orient() (Nov 5 tree-corner fix).
    "camelback-mountain-resort": {
        "facing": 184.7,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        "ridge_fade": 0.10,
    },
    # Bogus Basin. Lock the pre-pad automatic camera (169.96) so horizon
    # and DEM_PAD edits cannot flip orient().
    "bogus-basin-mountain-recreation-area": {
        "facing": 169.96,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        "ridge_fade": 0.10,
    },
    # Sierra-at-Tahoe. Zoomed out x1.05 from the published sheet
    # (frame_scale 1/1.05). Lock facing at automatic 128.65 so DEM_PAD for
    # bottom-left trees cannot flip orient().
    "sierra-at-tahoe-ski-resort": {
        "facing": 128.65,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        "frame_scale": 0.952,
        "ridge_fade": 0.10,
    },
    # Shames Mountain only. The automatic render faced 334.2 and orient()
    # kept it. 4.2 is 30° further, which turns the bird's-eye drawing
    # 30° counter-clockwise. Edit this number.
    "shames-mountain": {
        "facing": 4.2,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    # Crystal Mountain, Washington only. Not Crystal Mountain, Michigan.
    # The automatic render faced 77.0 (the 257.0 guess, flipped by
    # orient()). 257.0 is 180° further and turns that bird's-eye drawing
    # upside down. The sheet still frames the runs. Edit this number.
    # job 20261213cmw: elevation 15.0 -> 25.0 (camera raised 10°, 10°
    # steeper, more top-down, so the summit and ridgeline sit in the
    # frame). Facing stays 257.0. Plan rotation is unchanged.
    "crystal-mountain-washington": {
        "facing": 257.0,
        "elevation": 25.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Three Summits only. The automatic render faced 69.3 (the 249.3
    # guess, flipped by orient()). 249.3 is 180° further and turns that
    # bird's-eye drawing upside down. The sheet still frames the runs.
    # Edit this number.
    "three-summits": {
        "facing": 249.3,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # 49° North only. The automatic render faced 25.3 (the 205.3 guess,
    # flipped by orient()). 205.3 is 180° further and turns that bird's-eye
    # drawing upside down. The sheet still frames the runs. Edit this number.
    # Mt Baker. Locked at the 221.3 the automatic render chose, so the
    # wider DEM crop (DEM_PAD) cannot nudge the facing.
    "mt-baker": {
        "facing": 221.3,
    },
    "49-north-mountain-resort": {
        "facing": 205.3,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Mount Spokane only. The automatic render faced 95.0 (the 275.0
    # guess, flipped by orient()). Front was 95.0. Back was 277.6, the
    # bearing of the west-side runs (Yeti Crossing, Broken Thumb, Pinball,
    # Big Timber and the trails with them), 2.6° off a straight opposite.
    # 55.0 and 237.6 are 40° less, which turns each drawing 40° clockwise.
    # The pair stays 2.6° off opposite. Same Front / Back toggle as Mount
    # Washington. Edit these numbers.
    "mt-spokane": {
        "views": {"front": 55.0, "back": 237.6},
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    # Bear Valley (CA) only. Automatic facing was 359.9 and orient() flipped
    # it to 179.9, which is the published front bird's-eye. Back is the
    # straight opposite (359.9), a rear side view of the same hill. Same
    # Front / Back toggle as Mount Washington / Lake Louise / Mt Spokane.
    # Edit these numbers. Locking both stops a wider DEM_PAD from flipping
    # orient() (Nov 5 standing tree-fill rule).
    "bear-valley": {
        "views": {"front": 179.9, "back": 359.9},
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        "ridge_fade": 0.10,
    },
    # Bear Mountain (CA / San Bernardino) only. Automatic facing was 7.39
    # (the 187.39 guess, flipped by orient()). 267.4 is 100° less, which
    # turns the bird's-eye drawing 100° clockwise. Plan view was turned
    # 180° separately (7.39 → 187.39) and is not locked to this (Nov 5).
    "bear-mountain": {
        "facing": 267.4,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        "ridge_fade": 0.10,
    },
    # White Pass only. The automatic guess was 172.4 and orient() flipped
    # it, so the drawing faced 352.4. 62.4 was 70° further. 107.4 is
    # another 45° further, which turns the bird's-eye drawing a further
    # 45° counter-clockwise. Edit this number.
    # Stevens Pass only. The automatic render faced 46.9 (the 226.9 guess,
    # flipped by orient()). 116.9 is 70° further clockwise, which turns the
    # bird's-eye drawing 70° counter-clockwise. Facing stays 116.9.
    # The plan was the same turn (PLAN_TURN_DEG -116.9). It is now another
    # 30° counter-clockwise, -146.9, and the run box is recentred above
    # the banner. Bird's-eye framing is unchanged.
    # job 20261118sp45: facing 116.9 -> 161.9
    # job 20261118sp35: facing 161.9 -> 196.9
    # job 20261118sp20: facing 196.9 -> 216.9
    # job 20261206spt10: elevation 15.0 -> 25.0 (10° steeper, more top-down; facing stays 216.9; plan unchanged)
    "stevens-pass": {
        "facing": 216.9,
        "elevation": 25.0,
    },
    # Alpental only. The automatic render faced 71.1 (the 251.1 guess,
    # flipped by orient()). 251.1 is 180° further and turns that bird's-eye
    # drawing upside down. The plan stays as it is. Facing is locked so a
    # wider DEM_PAD cannot flip orient(). The default 1 px horizon stays.
    # Published strokes stay 2.2 / 1.7 so a denser contour count cannot thin them.
    "alpental": {
        "facing": 251.1,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Pomerelle only. The automatic render faced 32.5; turned 180°.
    "pomerelle-mountain-resort": {
        "facing": 212.5,
    },
    # Powder Mountain (Utah) only, not Lost Trail. Automatic 6.5; turned 180°.
    # job 20261209maps: facing 186.5 -> 196.5 (10° counter-clockwise on screen);
    # elevation 15.0 -> 25.0 (10° steeper, more top-down). Plan is unchanged.
    # Strokes stay 2.2 / 1.7.
    "powder-mountain-ski-resort": {
        "facing": 196.5,
        "elevation": 25.0,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    "white-pass-ski-area": {
        "facing": 107.4,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    # Mount Shark only. Automatic facing was 172.4. 162.4 is 10° less,
    # which turns the drawing 10° clockwise on screen. full_ground fits
    # the whole DEM crop. The run window left the peak and the near slope
    # outside the mesh, so both were projected off the sheet and clipped.
    "mt-shark": {
        "facing": 162.4,
        "full_ground": True,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Grandvalira only. The automatic render faced 5.4 (the 185.4
    # guess, flipped by orient()). 185.4 is 180° further and turns that
    # bird's-eye drawing upside down. Edit this number.
    "grandvalira": {
        "facing": 185.4,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    # Uniform shrink around the sheet centre, after the usual fit.
    # Plan views of Marmot and Nakiska are scaled in the catalog instead.
    # Marmot's automatic facing was 255.5 and orient() kept it. 240.5 was
    # 15° less. 220.5 is another 20° less, which turns the bird's-eye
    # drawing a further 20° clockwise.
    "marmot-basin": {
        "facing": 220.5,
        "frame_scale": 0.91,
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    "nakiska": {"frame_scale": 0.95},
    # Purgatory Resort only. The automatic render faced 10.7 (the 190.7
    # guess, flipped by orient()). 190.7 is 180° further and turns that
    # bird's-eye drawing upside down. Plan view is unchanged (Nov 5).
    "purgatory-resort": {
        "facing": 190.7,
        "elevation": 15.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    # Colorado half turns. Each automatic facing (in brackets) plus 180°,
    # which turns the bird's-eye drawing 180°. The plan is turned to match.
    "crested-butte-mountain-resort": {"facing": 154.3},  # (334.3)
    # Plan fit is the run box in hill-index, [349.8, 123.1, 885.8, 433.8].
    # The long lift on the left is clipped. This facing is unchanged.
    "wolf-creek-ski-area": {"facing": 218.3},  # (38.3)
    "monarch-mountain": {"facing": 234.3},  # (54.3)
    # job 20261116abs: facing 148.3 -> 178.3
    "arapahoe-basin": {"facing": 178.3},  # (328.3)
    # Winter Park. frame_scale 0.855 is the earlier 0.95 times 0.9.
    # Facing is locked at 217.3 (job 20261123wp20ccw). Ridge settings,
    # elevation 15°, frame_scale 0.855 and DEM_PAD 1.8 stay. Plan is
    # scaled 0.90 about the frame centre (job 20261123wpz10). Plan fit is the
    # run box in hill-index, [93.3, 93.2, 801.4, 906.7]. The long lift to the bottom stays
    # clipped (20261116wpz).
    # job 20261116wpz: frame_scale 0.95 -> 0.855
    # job 20261123wp10ccw: facing None -> 207.3
    # job 20261123wp20ccw: facing 207.3 -> 217.3
    "winter-park-resort": {"frame_scale": 0.855, "facing": 217.3},
    # Sunlight. frame_scale stays 0.95 and the automatic camera stays.
    # Runs that pass behind a ridge stay on the line at 10% opacity.
    # ZBUF_TOL stops the foreground and summit contours that draw through
    # those ridges.
    "sunlight-mountain-resort": {"frame_scale": 0.95, "ridge_fade": 0.10},
    # Vail only. Facing 109.8 is the previous 102.8 turned 7° counter-clockwise
    # (102.8+7 = 109.8). The plan is the previous sheet (turned to match
    # facing 102.8, i.e. PLAN_TURN −102.8) turned another 15° clockwise to
    # −87.8 and recentred above the banner. Facing is locked so a wider
    # DEM_PAD cannot nudge orient(). Run and lift widths stay the published
    # 2.2 / 1.7 so a denser contour count cannot thin them. The lightbox
    # still draws runs at the per-hill 1.2px.
    "vail": {
        "facing": 109.8,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Breckenridge only. Facing locked at the published automatic 247.1 so a
    # wider DEM_PAD cannot nudge orient(). Frame is unchanged (no frame_scale).
    # Run and lift widths stay the published 2.2 / 1.7 so a denser contour
    # count cannot thin them. Ridge clip uses the Stevens Pass no-cross
    # joins and hidden-midpoint splits; 1 px / 4-sample horizon stays.
    "breckenridge": {
        "facing": 247.1,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # New England batch (US sheets, --edge-margin 70). post_scale 0.95 pulls
    # the sheet back 5% after the margin fit. Killington is pulled back a
    # further 6% (0.95 / 1.06) with no pan. Gunstock is locked to the plan's north-up
    # facing (the automatic camera faced 208.4).
    "gunstock-recreation-area": {"facing": 0.0, "post_scale": 0.95},
    "stratton-mountain-resort": {"facing": 230.9, "post_scale": 0.95},
    "killington-resort": {"facing": 250.5, "post_scale": 0.8962},
    "jay-peak-resort": {"facing": 242.0, "post_scale": 0.95},
    "mad-river-glen": {"facing": 254.2, "post_scale": 0.95},
    "blue-mountain-ski-resort": {"facing": 228.1, "post_scale": 0.95},
    # Snowbird only. One bird's-eye. Facing 179.6 is the previous 209.6
    # turned 30° clockwise (209.6-30 = 179.6). frame_scale stays 0.931/1.10.
    # Re-rendered from the DEM with the default 1 px horizon. The plan is
    # unchanged (still the earlier 50° counter-clockwise turn). The back
    # view is gone. Facing is locked so a wider DEM_PAD cannot flip orient().
    # job 20261116sb40: facing 179.6 -> 219.6
    # job 20261117sb45: facing 219.6 -> 174.6
    # job 20261117sb15: facing 174.6 -> 189.6
    # job 20261117sb45r: facing 189.6 -> 174.6
    # job 20261123sb10f: elevation 15.0 -> 5.0 (10° flatter, more side-on; facing stays 174.6, frame_scale stays 0.931 / 1.10)
    # job 20261126sb30: elevation 5.0 -> 30.0 (25° steeper, more top-down; facing stays 174.6, frame_scale stays 0.931 / 1.10)
    "snowbird": {
        "facing": 174.6,
        "elevation": 30.0,
        "frame_scale": 0.931 / 1.10,
    },
    # Park City. Automatic facing is 215.1. Locked so a later input
    # refresh cannot drift the bird's-eye. frame_scale stays the default
    # 1.0. run_width and lift_width are the published 2.2 / 1.7; without
    # an explicit camera width the 1400-contour cutoff would thin them.
    # job 20261123pc7ccw: facing 215.1 -> 222.1
    "park-city-mountain-resort": {
        "facing": 222.1,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Mammoth Mountain. Automatic facing is 218.3. Locked so a later input
    # refresh cannot drift the bird's-eye. frame_scale stays the default
    # 1.0. run_width and lift_width are the published 2.2 / 1.7.
    "mammoth-mountain": {
        "facing": 218.3,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Palisades Tahoe (Olympic Valley). Automatic facing is 217.5. Locked
    # so a later input refresh cannot drift the bird's-eye. frame_scale
    # stays the default 1.0. run_width and lift_width are the published
    # 2.2 / 1.7.
    "palisades-tahoe-olympic-valley": {
        "facing": 217.5,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Keystone. Automatic facing is 128.97, the published calculated
    # camera that matches the plan at -128.97. Locked so a later input
    # refresh cannot drift the bird's-eye. frame_scale stays the default
    # 1.0. run_width and lift_width are the published 2.2 / 1.7.
    # job 20261116ky12: frame_scale 1.0 -> 0.95
    # job 20261116ky12: frame_scale 0.95 -> 0.95
    "keystone": {
        "facing": 128.97,
        "run_width": 2.2,
        "lift_width": 1.7,
        "frame_scale": 0.95,
    },
    # Beaver Creek. Facing 185.87 is locked. The plan stays at 164.11°.
    # frame_scale 0.95 zooms the bird's-eye out 5%. The plan is scaled
    # 0.95 about its centre; hill-index bounds stay at the previous card
    # window so the zoom-out is visible. run_width and lift_width stay
    # the published 2.2 / 1.7.
    # job 20261116bvz: frame_scale 1.0 -> 0.95
    "beaver-creek": {
        "facing": 185.87,
        "run_width": 2.2,
        "lift_width": 1.7,
        "frame_scale": 0.95,
    },
    "snowbasin-resort": {"facing": 236.5, "frame_scale": 0.866},
    "alta-ski-area": {"facing": 149.2, "frame_scale": 0.908},
    # Sugarloaf keeps its published scale and facing.
    "sugarloaf": {"facing": 191.2, "frame_scale": 0.784},
    # Kicking Horse only. 0.86 pulls the sheet back 14% around the centre,
    # the same pull-back as Revelstoke.
    "kicking-horse-resort": {"frame_scale": 0.86},
    # Station touristique Stoneham only. Zoomed out x1.05 from the published
    # sheet (2026-11-05): frame_scale 1/1.05 pulls the sheet back ~5% around
    # the centre. Automatic facing stays.
    "station-touristique-stoneham": {"frame_scale": 0.952},
    # Cannon Mountain only. Zoomed out x1.05 from the published sheet (2026-11-05):
    # frame_scale 1/1.05 pulls the sheet back ~5% around the centre. Automatic facing stays.
    "cannon-mountain": {"frame_scale": 0.952},
    # Attitash Mountain Resort only. Facing locked at the pre-pad automatic
    # camera (161.9) so DEM_PAD 2.6 for BL/BR tree corners cannot nudge it.
    # No bird's-eye frame_scale change — plan zoom is separate (hill-index bounds).
    "attitash-mountain-resort": {"facing": 161.9},
    # Lost Trail only. The published bird's-eye faces 262.2. A fresh
    # automatic solve came out 265.1, which would turn the sheet. Lock
    # 262.2 so the ridge clip does not move the camera. No frame_scale.
    "lost-trail": {"facing": 262.2},
    # Sugarbush (job 20261209sbt). Facing locked at the automatic camera the
    # published sheet uses (254.06) so the wider DEM_PAD cannot nudge orient().
    # Frame, zoom and the US 70 px margin fit are unchanged.
    "sugarbush-resort": {"facing": 254.06},
    # Black Mountain (NH). Lock the pre-pad automatic camera (334.3) so a
    # wider DEM_PAD cannot flip orient(). Top-left trees and contours were
    # past the default 1.0 crop (same pattern as Fernie / Marmot / Holiday
    # Valley / Mont Blanc). Rebuild with --edge-margin 70 and SH_EDGE_MARGIN=70
    # (US sheet).
    "black-mountain": {"facing": 334.3},
    # Murray Ridge only. Zoomed out x1.15 from the published sheet (2026-11-05):
    # frame_scale 1/1.15 pulls the sheet back 15% around the centre.
    # Mont Tremblant only. Automatic bird's-eye facing was 139.03. 319.03 is
    # 180° further (139.03+180), which turns that drawing 180° (Nov 5).
    # Plan view is unchanged except for a separate 10% zoom-out of bounds.
    # job 20261123mt180: facing 319.03 -> 139.03
    # job 20261123mt180: facing 139.03 -> 319.03
    # job 20261206mt4510: facing 319.03 -> 4.03 (45° counter-clockwise; 319.03+45=364.03); elevation 15.0 -> 25.0 (10° steeper, more top-down; plan unchanged)
    "mont-tremblant-resort-station-mont-tremblant": {
        "facing": 4.03,
        "elevation": 25.0,
        "depth_scale": DEPTH_SCALE,
        "sun": {"elevation": SUN_ELEVATION, "intensity": SUN_INTENSITY, "ambient": SUN_AMBIENT},
    },
    "murray-ridge": {"frame_scale": 0.870},
    # Sommet Saint-Sauveur only. Zoomed out x1.10 from the published sheet (2026-11-05):
    # frame_scale 1/1.10 pulls the sheet back 10% around the centre. Facing locked
    # at the pre-pad automatic camera so a wider DEM_PAD cannot nudge it.
    "sommet-saint-sauveur": {"facing": 177.6, "frame_scale": 0.909},
    # Whistler only. Run and lift strokes are 22% under the defaults
    # (2.2 and 1.7). Automatic facing was 155.4. 143.4 is 12° less, which
    # turns the drawing 12° clockwise on screen. 143.4 is 15° more than
    # 128.4, another 15° counter-clockwise.
    "whistler-blackcomb": {
        "facing": 143.4,
        "run_width": 1.716,
        "lift_width": 1.33,
    },
    # Big White only. Run and lift strokes are 38% under the defaults
    # (2.2 and 1.7). No facing here, so the automatic camera stays.
    "big-white-ski-resort": {"run_width": 1.36, "lift_width": 1.05},
    # Sun Peaks only. Run and lift strokes are 11% under the defaults
    # (2.2 and 1.7), halfway to Whistler's 22%. Runs that pass behind a
    # ridge stay on the line at 10% opacity. Plan was at facing 329.55;
    # 14.55 is 45° further (329.55+45), which turns the drawing 45°
    # counter-clockwise; the plan view is turned to match (Nov 5).
    # 264.55 is 110° clockwise from 14.55 (Nov 16); the plan view is turned
    # 110° clockwise to match (14.55° → 264.55° CCW from north-up).
    # job 20261123spe15: elevation 15.0 -> 30.0 (15° steeper, more top-down; facing stays 264.55, frame_scale stays 1.0)
    # job 20261123sp10: elevation 30.0 -> 10.0 (10° total, flatter than the old 15; facing stays 264.55, frame_scale stays 1.0)
    # job 20261123sp25: elevation 10.0 -> 25.0 (25° total; facing stays 264.55, frame_scale stays 1.0)
    "sun-peaks-resort": {
        "facing": 264.55,
        "elevation": 25.0,
        "run_width": 1.96,
        "lift_width": 1.51,
        "ridge_fade": 0.10,
    },
    # Revelstoke only. Automatic facing was 103.8. 76.8 is 27° less,
    # which turns the drawing 27° clockwise on screen. 0.86 pulls the
    # sheet back 14% around the centre. Edit the facing.
    # 106.8 is 30° more than 76.8, which turns the drawing 30°
    # counter-clockwise; the plan view is turned to match.
    # 121.8 is another 15° more, a further 15° counter-clockwise (Nov 4);
    # the plan view is turned to match.
    "revelstoke-mountain-resort": {
        "facing": 121.8,
        "frame_scale": 0.86,
        # Runs that pass behind a ridge stay on the line at 10% opacity
        # across the whole mountain, the same treatment as Sunshine
        # through Castle.
        "ridge_fade": 0.10,
    },
    # SilverStar only. Run and lift strokes are 22% under the defaults.
    # Automatic facing was 274.3. 279.3 is 5° further, which turns the
    # drawing 5° counter-clockwise on screen. Elevation 26 looks down
    # more steeply than the usual 15. Edit the facing.
    "silver-star-mountain-resort": {
        "facing": 279.3,
        "elevation": 26.0,
        "depth_scale": DEPTH_SCALE,
        "run_width": 1.716,
        "lift_width": 1.33,
    },
    # RED Mountain only. Run and lift strokes sit between Sun Peaks and
    # Sunshine Village, about 16.5% under the defaults (2.2 and 1.7).
    # Automatic facing was 289.3 and orient() kept it. 269.3 is 20° less,
    # which turns the drawing 20° clockwise on screen. Edit the facing.
    "red-mountain-resort": {
        "facing": 269.3,
        "run_width": 1.84,
        "lift_width": 1.42,
        # Runs that pass behind a ridge stay on the line at 10% opacity.
        "ridge_fade": 0.10,
    },
    # Panorama only. The sheet sits 10% smaller. Strokes match RED
    # Mountain, about 16.4% under the defaults. Elevation 18 looks down
    # a little more steeply than the usual 15. The automatic camera stays.
    "panorama-mountain-resort": {
        "frame_scale": 0.9,
        "run_width": 1.84,
        "lift_width": 1.42,
        "elevation": 18.0,
        "depth_scale": DEPTH_SCALE,
    },
    # Whitewater only. Automatic facing was 88.5 and orient() kept it.
    # 58.5 is 30° less, which turns the drawing 30° clockwise on screen.
    # 43.5 is 15° less than 58.5, which turns the drawing 15° clockwise
    # on screen. Its old screen-space horizon bands (top-left and
    # bottom-left corners) no longer matched the turned sheet and cut the
    # top-left ridges, so they were removed. A bottom-left-only pass (below)
    # hides back slopes stacked behind the near foreground ridge.
    # job 20261118ww135: facing 43.5 -> 178.5
    # job 20261118ww35cw: facing 178.5 -> 143.5
    # job 20261118ww30cw: facing 143.5 -> 113.5
    # job 20261118ww12ccw: facing 113.5 -> 125.5
    # job 20261118ww10z5: facing 125.5 -> 135.5
    "whitewater-ski-resort": {
        "facing": 135.5,
    },
    # Castle only. Elevation 18 looks down a little more steeply than the
    # usual 15, the same bump as Panorama, so the ski lines clear the
    # ridges in front. Runs behind a ridge stay at 10% opacity. The
    # automatic facing stays.
    "castle-mountain-resort": {
        "elevation": 18.0,
        "depth_scale": DEPTH_SCALE,
        "ridge_fade": 0.10,
    },

    # Mont Sutton only. Zoomed out x1.15 from the published sheet (2026-11-05):
    # frame_scale 1/1.15 pulls the sheet back 15% around the centre.
    "mont-sutton": {
        "frame_scale": 0.870,
    },
    # Mont-Sainte-Anne only. Zoomed out x1.10 from the published sheet
    # (2026-11-05): frame_scale 1/1.10 pulls the sheet back 10% around the
    # centre. Automatic facing stays.
    # job 20261213msatilt: elevation 15.0 -> 25.0 (10° steeper, more top-down,
    # so more of the summit shows). Facing locked at the automatic 287.3708
    # (it prints as 287.4; orient kept it) so the rotation stays. frame_scale
    # stays 0.909. Strokes stay 2.2 / 1.7.
    "mont-sainte-anne": {
        "facing": 287.3708,
        "elevation": 25.0,
        "frame_scale": 0.909,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Le Massif only. Zoomed out x1.15 from the published sheet (frame_scale
    # 1/1.15): more terrain visible in the bird's-eye. Facing locked at the
    # automatic 264.4 so a wider DEM_PAD cannot nudge orient().
    "le-massif": {
        "facing": 264.4,
        "frame_scale": 0.870,
    },
    # Lutsen Mountains only. Automatic bird's-eye facing was 309.1. 269.1 is
    # 40° less, which turns the drawing 40° clockwise on screen. No bird's-eye
    # zoom (frame_scale stays 1.0). Facing locked so a wider DEM_PAD cannot
    # nudge orient() (2026-11-05).
    # job 20261209maps: facing 269.1 -> 294.1 (25° counter-clockwise on screen).
    # Plan is a separate 15° clockwise turn. Strokes stay 2.2 / 1.7.
    # job 20261213lutilt10: elevation 15.0 -> 25.0 (10° higher, more top-down;
    # pitch 75 -> 65). Facing stays 294.1. frame_scale stays 1.0. The US
    # sheet is refit with edge margin 70: margin scale 0.969, vcenter -16.8.
    # The plan view is not rebuilt. Strokes stay 2.2 / 1.7.
    "lutsen-mountains": {
        "facing": 294.1,
        "elevation": 25.0,
        "frame_scale": 1.0,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Whitecap Mountain only. Automatic facing was 53.9 (orient() flipped
    # default 233.9 so the summit sat away from the viewer). 233.9 is 180°
    # clockwise from 53.9. Facing is locked so a wider DEM_PAD cannot
    # nudge orient() after the turn.
    "whitecap-mountain": {
        "facing": 233.9,
    },
    # Sundance Resort only. Automatic facing was 38.9 (orient() flipped
    # default 218.9 so the summit sat away from the viewer). 138.9 is 100°
    # counter-clockwise from 38.9. 248.9 is another 110° counter-clockwise
    # (138.9+110). The plan view is turned to match. Facing is locked so a
    # wider DEM_PAD cannot nudge orient() after the turn.
    "sundance-resort": {
        "facing": 248.9,
        # Published sheet uses the site defaults (2.2 / 1.7). Lock them so a
        # dense contour count cannot thin the strokes on this rebuild.
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Taos Ski Valley only. Automatic facing is 195.7 (orient() kept the
    # fall line). Locked so a later DEM_PAD cannot flip it. frame_scale
    # 1/1.10 pulls the published sheet back 10% around the centre. The
    # 1.0 DEM crop already reaches those edges, so the pad stays 1.0.
    # The plan view is turned separately, 120° clockwise. Published
    # strokes stay 2.2 / 1.7. The default 1 px horizon pass stays on.
    "taos-ski-valley": {
        "facing": 195.7,
        "frame_scale": 0.909,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Red Lodge Mountain only. Zoomed out x1.10 from the published sheet
    # (2026-11-16): frame_scale 1/1.10 pulls the bird's-eye back 10% around
    # the sheet centre. 214.6033365795 is the published automatic facing
    # (it prints as 214.6; orient kept it). Locked so a wider DEM_PAD cannot
    # flip it. The plan is that same turn, zoomed by the hill-index bounds,
    # and is not re-rotated. The default 1 px horizon pass stays.
    "red-lodge-mountain": {
        "facing": 214.6033365795,
        "frame_scale": 0.909,
    },
    # Ski Apache. Zoomed out to 0.91 of the published sheet (about 10%).
    # Facing stays locked at the automatic 232.78 so a wider DEM_PAD cannot
    # nudge orient(). Plan zoom is separate (hill-index bounds × 1/0.91
    # around the same centre). No horizon entry: the default 1 px pass stays.
    "ski-apache": {
        "facing": 232.78,
        "frame_scale": 0.91,
    },
    # Steamboat Ski Resort only. Automatic facing was 93.0 (orient() kept
    # the fall line; it measures 92.996). 128.0 is 35° further clockwise,
    # which turns the bird's-eye drawing 35° counter-clockwise on screen.
    # The plan view is turned the same way, from -93.0 to -128.0, and is
    # not changed here. Zoomed out ~12% from the published sheet
    # (2026-11-16): frame_scale 0.88 pulls the bird's-eye back around the
    # sheet centre. Facing stays locked at 128.0 so a wider DEM_PAD cannot
    # flip it. Published strokes stay 2.2 / 1.7. The default 1 px horizon
    # pass stays on.
    "steamboat-ski-resort": {
        "facing": 128.0,
        "frame_scale": 0.88,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # job 20261116cu45: facing 197.3 -> 242.3
    # job 20261123cu10: facing 242.3 -> 232.3, elevation 15.0 -> 25.0
    "copper-mountain": {"facing": 232.3, "elevation": 25.0},
    # Telluride. Automatic facing was 160.08 (orient kept the fall line).
    # 150.08 is 10° less, which turns the bird's-eye 10° clockwise.
    # frame_scale stays 1.0. US sheet, rebuilt with --edge-margin 70.
    # job 20261116tel: facing 160.08 -> 150.08
    "telluride-ski-area": {"facing": 150.08},
    # Hunter Mountain. Automatic facing was 216.53 (orient kept the fall line).
    # Locked so the wider DEM_PAD cannot nudge it (the wider grid moves the
    # automatic value to 216.37). Camera and framing are otherwise unchanged.
    "hunter-mountain": {"facing": 216.53},
    # job 20261116lov: facing 252.34 -> 272.34 (20° counter-clockwise)
    # job 20261117lv30: facing 272.34 -> 242.34
    # job 20261126lv10: facing 242.34 -> 232.34
    "loveland-basin-ski-area": {"facing": 232.34},
    # job 20261117ok180: facing 95.79 -> 275.79 (180°)
    # job 20261117ok30: facing 275.79 -> 305.79
    "okemo-mountain": {"facing": 305.79},
    # job 20261120dvrc: facing None -> 227.8
    # job 20261120dvrc: post_scale 1.0273 keeps the published zoom (pre edge-margin sheet)
    # job 20261120dvrc: facing 227.8 -> 227.8
    "deer-valley-resort": {"facing": 227.8, "post_scale": 1.0273},
    # job 20261127brobe: elevation 15.0 -> 25.0 (10° steeper, more top-down; facing stays 193.0, auto-fit framing)
    # job 20261127brobe2: elevation 25.0 -> 20.0 (5° flatter); facing 193.0 -> 178.0 (15° clockwise); auto-fit framing
    # job 20261127broz12: frame_scale 1.0 -> 0.88 (zoom out 12%; was auto-fit default 1.0; facing stays 178.0, elevation stays 20.0)
    "bromont-montagne-d-experience": {
        "facing": 178.0,
        "elevation": 20.0,
        "frame_scale": 0.88,
    },
    # job 20261127ahl22: facing None -> 225.9
    # job 20261127ahl22: facing 225.9 -> 225.9
    # job 20261127ahl10cw: facing 225.9 -> 215.9
    "aspen-highlands": {"facing": 215.9},
    # job 20261127asmpad: facing None -> 199.21
    "aspen-mountain": {"facing": 199.21},
    # Whitefish. The published automatic facing is 350.7 (edge margin 70
    # reproduces the live runs). 12.7 is 22° further counter-clockwise.
    # job 20261209maps: facing 350.7 -> 12.7. Plan is turned the same way.
    # Strokes stay 2.2 / 1.7.
    "whitefish-mountain-resort": {
        "facing": 12.7,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Mount Snow. The published automatic facing is 249.0. Locked so the
    # wider DEM cannot move it. post_scale 1/1.10 zooms the bird's-eye out
    # 10% after the US margin fit (a frame_scale of 1/1.10 only reached
    # 0.95 of the live sheet, because that sheet is already margin-fitted).
    # job 20261209maps: post_scale 1.0 -> 1/1.10. Plan zoom is separate.
    "mount-snow": {
        "facing": 249.0,
        "post_scale": 1 / 1.10,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # Big Bear Ski Resort (Pennsylvania), not Bear Mountain in California.
    # Published automatic facing is 231.3. 51.3 is 180° further, which turns
    # the bird's-eye upside down. Locked so the wider DEM cannot flip it.
    # post_scale 1/1.10 zooms out 10% after the US margin fit.
    # job 20261209bbpa: facing 231.3 -> 51.3; post_scale 1.0 -> 1/1.10.
    "big-bear-ski-resort": {
        "facing": 51.3,
        "post_scale": 1 / 1.10,
        "run_width": 2.2,
        "lift_width": 1.7,
    },
    # job 20261206br30: facing None -> 191.5
    # job 20261206brtilt: elevation 15.0 -> 25.0 (10° steeper, more top-down; facing stays 191.5)
    "brighton-resort": {"facing": 191.5, "elevation": 25.0},
    # Mission Ridge, Washington (not the Saskatchewan hill). Automatic
    # facing locked so the bird's-eye does not turn. Elevation stays 15.
    # Job 20261213mr2rc.
    "mission-ridge-2": {"facing": 211.5},
    # Solitude bird's-eye. Locked at the published automatic facing (207.7)
    # so the ridge clip cannot move the camera. Elevation, frame and
    # edge-margin fit stay as published. Job 20261213solr.
    "solitude-mountain-resort": {"facing": 207.7},
    # Montana Snowbowl bird's-eye. Automatic facing was 39.2775 and orient
    # kept it. 9.2775 is 30° less, which turns the drawing 30° clockwise
    # on screen. Elevation, frame and the ridge clip stay as published.
    # Plan view is unchanged. This entry is the locked camera for the sheet
    # and for the tree wash. A rebuild samples the trees here so they move
    # with the terrain. Do not turn an older wash on its own.
    # Jobs 20261213msbrot30 (sheet) and 20261213msbrot30b (wash).
    "montana-snowbowl": {"facing": 9.2775},
    # Smugglers' Notch bird's-eye. Automatic facing was 148.6953 (it
    # prints as 148.7) and orient kept it. 123.6953 is 25° less, which
    # turns the drawing 25° clockwise on screen. Elevation stays 15.
    # The 12 m depth buffer and the 1 px no-cross ridge clip stay.
    # The plan is turned by the same amount in its own frame.
    # Job 20261213smugrot25.
    "smugglers-notch-resort": {"facing": 123.6953},
}


def _xy_m(lon, lat, cos):
    return lon * 111320.0 * cos, lat * 110540.0


def ring_centreline(points, to_xy, close_m=3.0):
    """Open centreline of a closed piste ring, from one end to the other.

    The two vertices farthest apart are the ends of the glade. Samples
    halfway between the two side chains are the line that gets drawn.
    """
    ring = [tuple(p) for p in points]
    if len(ring) < 2:
        return None
    a = to_xy(ring[0])
    b = to_xy(ring[-1])
    if math.hypot(b[0] - a[0], b[1] - a[1]) > close_m:
        return None
    ring = ring[:-1]
    if len(ring) < 4:
        return None
    xy = [to_xy(p) for p in ring]
    far = -1.0
    i0 = i1 = 0
    count = len(ring)
    for i in range(count):
        xi, yi = xy[i]
        for j in range(i + 1, count):
            dist = math.hypot(xy[j][0] - xi, xy[j][1] - yi)
            if dist > far:
                far = dist
                i0, i1 = i, j

    def walk(start, end, step):
        chain = []
        i = start
        while True:
            chain.append(ring[i])
            if i == end:
                break
            i = (i + step) % count
        return chain

    chain_a = walk(i0, i1, 1)
    chain_b = walk(i0, i1, -1)

    def at(chain, t):
        plane = [to_xy(p) for p in chain]
        spans = [
            math.hypot(plane[i + 1][0] - plane[i][0], plane[i + 1][1] - plane[i][1])
            for i in range(len(chain) - 1)
        ]
        total = sum(spans)
        if total < 1e-9:
            return chain[0]
        target = max(0.0, min(1.0, t)) * total
        acc = 0.0
        for i, span in enumerate(spans):
            if acc + span >= target - 1e-9:
                u = 0.0 if span < 1e-9 else (target - acc) / span
                u = max(0.0, min(1.0, u))
                p0, p1 = chain[i], chain[i + 1]
                return (p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u)
            acc += span
        return chain[-1]

    steps = max(8, min(24, max(len(chain_a), len(chain_b)) * 2))
    line = []
    for i in range(steps):
        t = i / (steps - 1)
        pa, pb = at(chain_a, t), at(chain_b, t)
        line.append((0.5 * (pa[0] + pb[0]), 0.5 * (pa[1] + pb[1])))
    return line


def open_closed_run(run):
    """Replace each closed downhill ring with one centreline."""
    lines = []
    changed = False
    for line in run.get("lines") or []:
        if len(line) < 4:
            lines.append(line)
            continue
        lat = line[len(line) // 2][1]
        cos = math.cos(lat * math.pi / 180.0)

        def to_xy(p, _cos=cos):
            return _xy_m(p[0], p[1], _cos)

        opened = ring_centreline(line, to_xy, 3.0)
        if opened:
            lines.append(opened)
            changed = True
        else:
            lines.append(line)
    if not changed:
        return run
    out = dict(run)
    out["lines"] = lines
    return out


def load_geom():
    data = json.loads(GEOM.read_text())
    runs, lifts = data["runs"], data["lifts"]
    # RED Mountain only. Eight glades are stored as closed rings and stroke
    # as hollow boxes. A centreline replaces each ring.
    if GEOM.name.startswith("red-mountain-resort"):
        runs = [open_closed_run(run) for run in runs]
    return runs, lifts


# Extra DEM on every side of the runs, in multiples of the run span.
# 1.0 is one span each side. A rotated sheet still leaves a corner of the
# frame outside that crop, because the crop is a lat/lon rectangle and the
# bird's-eye is not. Fernie's top-right, Marmot's top-left, and White Pass's
# top edge need 1.8 to reach the frame, up to the edge fade.
DEM_PAD = {
    # Mission Ridge, Washington. The bird's-eye tree wash stopped on the
    # canvas at paper y = -20. A wider crop reaches the forest behind that
    # edge. Facing stays locked, so the pad does not move the camera.
    "mission-ridge-2": 2.4,
    # Mont Tremblant, bird's-eye turned 180°: 2.6 fills edge trees after the turn
    # (same as Hallis / Mount Washington top-right).
    "mont-tremblant-resort-station-mont-tremblant": 2.6,
    # New England batch and Blue Mountain: zoomed-out sheets reach past the default crop.
    "gunstock-recreation-area": 1.8,
    "stratton-mountain-resort": 1.8,
    "killington-resort": 1.8,
    "jay-peak-resort": 1.8,
    "mad-river-glen": 1.8,
    "blue-mountain-ski-resort": 1.8,
    "fernie-alpine-resort": 1.8,
    "marmot-basin": 1.8,
    "white-pass-ski-area": 1.8,
    # Norquay's bottom-right corner was bare.
    "mt-norquay": 1.8,
    # Mount Washington front (facing 46.7). After the Nov 4 20° turn the
    # top-right corner was still past the 1.8 crop, so contours and trees
    # stopped short there. 2.6 reaches the frame, same as Hallis / Lost Trail.
    "mount-washington-alpine-resort": 2.6,
    # Nov 5: rotated/tilted frames left corners past the default 1.0 crop,
    # so contours and tree wash were empty there. Same fix as Fernie/Marmot.
    "purden-ski-village": 1.8,
    "mount-cain-alpine-park": 1.8,
    # Harper. 1.8 still left the top-right banner corner bare of trees
    # and contours; 2.6/4.0 still sparse there. 5.0 reaches the frame
    # edge (same pattern as Caledonia after its flip).
    "harper-mountain": 5.0,
    # Nipika (facing 67.7). The near edge of the 2.2 crop cuts a white wedge
    # across the bottom of the sheet: no contours and no trees, while the
    # right side still reaches the frame. 5.0 brings genuine DEM past that
    # edge (Harper / Le Massif pattern). Facing stays locked.
    "nipika": 5.0,
    # Hallis Lake turned 165°; corners need the wider 2.6 crop.
    "hallis-lake-ski-trails": 2.6,
    # Whitewater (facing 43.5). The bottom-left corner
    # was past the DEM crop, so its contours stopped short.
    "whitewater-ski-resort": 1.8,
    # 49 Degrees North (facing 205.3). The run box is wide and shallow, so
    # the 1.0 crop was only 171 DEM rows tall. The bird's-eye top-left and
    # bottom-right corners (top and bottom thirds) were past it: no
    # contours, and no trees, since the wash uses the same crop. 1.8 still
    # left the top-left corner bare. 2.6 reaches every corner.
    "49-north-mountain-resort": 2.6,
    # Mt Baker (facing 221.3). The top-left corner was past the DEM crop.
    "mt-baker": 1.8,
    # Colorado half turns: the turned sheet reaches past the default crop.
    "crested-butte-mountain-resort": 1.8,
    "wolf-creek-ski-area": 1.8,
    "monarch-mountain": 1.8,
    "arapahoe-basin": 1.8,
    "winter-park-resort": 1.8,
    "sunlight-mountain-resort": 1.8,
    # Purgatory Resort (facing 190.7, 180° turn). Corners past default 1.0 crop
    # after the turn; 1.8 reaches the frame (same as other Colorado half turns).
    "purgatory-resort": 1.8,
    # Lost Trail (facing 262.2). A small strip along the bottom-left and a
    # thin strip along the top were past the DEM crop, so contours and the
    # tree wash stopped short there.
    "lost-trail": 1.8,
    # Pajarito (facing 214.2). The top-left corner and the bottom-right
    # corner were past the DEM crop, so contours and trees stopped short.
    "pajarito-mountain": 1.8,
    # North Star Hill (facing 294.2). Plan 35° CW + bird's-eye 25° CW; 1.8
    # still left the bottom-right corner bare. 2.6 reaches every corner.
    "unnamed-hill-21": 2.6,
    # Snowbird, facing 179.6, frame_scale 0.931/1.10. The earlier 50° plan
    # turn, this 30° clockwise bird's-eye turn, and the extra 10% pull-back
    # reach past the 1.8 crop at the corners. 2.6 is the pad used after a
    # large turn (Sundance / Caledonia).
    "snowbird": 2.6,
    "snowbasin-resort": 1.8,
    "alta-ski-area": 1.8,
    # Sasquatch (facing 318.1). The bottom-right corner was past the DEM
    # crop, so contours and the tree wash stopped short there.
    "sasquatch-mountain-resort": 1.8,

    # Caledonia Nordic (facing 187.6, 180° flip). Default 1.0 left corners and
    # the left half of the tree wash past the DEM/WorldCover crop (left wash
    # alpha ~22 vs right ~29). 2.6 fills the frame and equalizes left/right
    # wash density. Same approach as Hallis / 49° North.
    "caledonia-nordic-ski-center": 2.6,
    # Murray Ridge, zoomed out x1.15: 1.8 still left the top-left corner short
    # of trees; 2.6 fills the new frame edges (same pad as Caledonia / Washington).
    "murray-ridge": 2.6,
    # Ski Mont Blanc (Quebec). Bird's-eye top-right trees were slightly
    # short of the frame (and bottom-left too). Subtle DEM_PAD 1.4 (from
    # default 1.0) reaches both corners without a large widen.
    "ski-mont-blanc": 1.4,
    # Sommet Saint-Sauveur, zoomed out x1.10: top banner and edge tree wash
    # were past the default 1.0 crop. 1.8 closes the top gap and fills the
    # edges the zoom opens (Lost Trail / Fernie / Sasquatch). 2.6 did not
    # further fill remaining empty bottom/right (real non-forest / village).
    "sommet-saint-sauveur": 1.8,

    # Mont Sutton, zoomed out x1.15: the wider sheet reaches past the 1.0 crop.
    "mont-sutton": 1.8,
    # Mont-Sainte-Anne, zoomed out x1.10: the wider sheet reaches past the
    # 1.0 crop at the corners, so contours and the tree wash need the same
    # widen used for Snowbird / Sasquatch.
    # job 20261213msatilt: 1.8 still reaches every corner and the top edge
    # after the 10° steeper camera.
    "mont-sainte-anne": 1.8,
    # Le Massif (zoomed out x1.15, frame_scale 0.870). Bottom-left and other
    # frame edges were past the default 1.0 crop, so contours and the tree
    # wash stopped short there on plan and bird's-eye. 1.8 and 2.6 still left
    # the zoomed bird's-eye bottom edge short; 4.0 reaches the frame after
    # the 15% pull-back (rotated lat/lon crop vs bird's-eye corners).
    # A later check (pad 8.0) left the bird's-eye bottom-left the same: that
    # corner is the St. Lawrence (WorldCover water), not a short crop.
    "le-massif": 4.0,
    # Station touristique Stoneham, zoomed out x1.05: BR+TL and other edges
    # past the default 1.0 crop. 1.8 still left TL short; 2.6 fills the zoomed
    # frame edges. Remaining BR thin spots are real non-forest / base area
    # (same note as Sommet Saint-Sauveur).
    "station-touristique-stoneham": 2.6,
    # Lutsen Mountains: plan zoomed out x1.10 and bird's-eye turned 40°
    # clockwise. Wider sheet / rotated corners reach past the default 1.0
    # crop, so contours and the tree wash need the same widen used for
    # Mont-Sainte-Anne / Snowbird / Sasquatch (2026-11-05).
    # job 20261209maps: 1.8 -> 2.6 after another 25° counter-clockwise
    # bird's-eye turn and a 15° clockwise plan turn.
    # job 20261213lutilt10: 2.6 still reaches the frame after the 10° higher
    # camera. The plan view is not rebuilt.
    "lutsen-mountains": 2.6,
    # job 20261209maps: plan and bird's-eye both turned 22° counter-clockwise.
    "whitefish-mountain-resort": 2.6,
    # job 20261209maps: plan zoomed out 10%. Bird's-eye is not re-rendered.
    # job 20261209sbt: 1.8 -> 2.4. The published bird's-eye was cut from a 1.0
    # DEM crop, which ends on a slanted line across the top and bottom of the
    # sheet (about 10% of the height at the left and 24% at the right at the
    # top), so contours and trees stopped short there. 2.4 reaches both edges.
    "sugarbush-resort": 2.4,
    # job 20261209maps: plan and bird's-eye both zoomed out 10%.
    "mount-snow": 2.6,
    # Angel Fire Resort (NM). Bird's-eye top-right and bottom-left corners
    # were past the default 1.0 crop, so contours and the tree wash stopped
    # short there. 1.8 reaches both corners (Lost Trail / Pajarito / Fernie).
    "angel-fire-resort": 1.8,
    # Cannon Mountain, zoomed out x1.05: widen DEM crop so edge trees reach the
    "cannon-mountain": 2.6,
    # Black Mountain (NH). Bird's-eye top-left was past the default 1.0
    # DEM/WorldCover crop, so contours and the tree wash stopped short
    # along a straight diagonal. 1.8 reaches the corner (Fernie / Marmot /
    # Pajarito / Angel Fire pattern). Plan top-left was already filled.
    "black-mountain": 1.8,
    # Bear Valley Front (179.9) and Back/rear (359.9). Both facings and the
    # Front/Back pair can leave frame corners past the default 1.0 crop, so
    # contours and the tree wash stop short there. 2.6 reaches the frame
    # (same as Mount Washington / Hallis / Stoneham).
    "bear-valley": 2.6,
    # Attitash Mountain Resort: bird's-eye bottom-left and bottom-right
    # corners were past the default 1.0 crop (trees stopped short). 1.8
    # still left BL/BR sparse; 2.6 reaches both corners (Lost Trail /
    # Fernie / Stoneham pattern). Plan zoom is separate; no BE frame_scale.
    "attitash-mountain-resort": 2.6,
    # Holiday Valley (NY). Bird's-eye top-right / top-left / bottom-left were
    # past the default 1.0 DEM/WorldCover crop, so contours and the tree wash
    # stopped short there. 1.8 and 2.6 still left TR/BL sparse; 4.0 reaches the
    # frame (Le Massif / Harper pattern). Remaining TR thin spots look like
    # real non-forest / base area.
    "holiday-valley": 4.0,
    # Mount Rose Ski Tahoe, plan zoomed out x1.10 and bird's-eye x1.15:
    # the wider sheet reaches past the default 1.0 crop at the corners, so
    # contours and the tree wash need the same widen used for Murray Ridge
    # / Attitash / Stoneham.
    "mount-rose-ski-tahoe": 2.6,
    # Bear Mountain (facing 267.4, 100° CW). Turned sheet corners reach past
    # the default 1.0 crop, so contours and the tree wash need a wider DEM
    # pad (same as Bear Valley / Attitash / Stoneham).
    "bear-mountain": 2.6,
    # Big Bear Ski Resort (Pennsylvania). A 180° bird's-eye turn plus a
    # 10% zoom reaches past the default crop.
    "big-bear-ski-resort": 4.0,
    # job 20261209maps: bird's-eye turned 10° counter-clockwise and tilted
    # 10° steeper. Plan is unchanged.
    "powder-mountain-ski-resort": 1.8,
    # Camelback Mountain Resort (PA). Bird's-eye top edge trees were past the
    # default 1.0 DEM/WorldCover crop, so contours and the tree wash stopped
    # short there. 2.6 reaches the top of the frame (Attitash / Bear Valley /
    # Stoneham pattern). Plan 180° flip is separate; no BE frame_scale change.
    "camelback-mountain-resort": 2.6,
    # Sierra-at-Tahoe, plan+bird's-eye zoomed out x1.05. Bottom-left trees
    # were past the default 1.0 crop on the wider sheet; 2.6 reaches the
    # corner (Attitash / Stoneham / Bear Valley pattern).
    "sierra-at-tahoe-ski-resort": 2.6,
    # Sun Peaks (facing 264.55, 110° CW). After the turn the fitted frame
    # reaches past the default 1.0 DEM crop, so contours and trees would
    # stop on a straight edge. 1.8 reaches that edge (same pad as the 150°
    # turn, Fernie / Marmot / Lost Trail pattern).
    "sun-peaks-resort": 1.8,
    # Sundance Resort (facing 248.9, another 110° CCW on the 138.9 sheet).
    # The turned corners reach past the default 1.0 crop, so contours and
    # the tree wash need the wider pad used after a large turn.
    "sundance-resort": 2.6,
    # Alpental (facing 251.1, 180° from the automatic 71.1). The bottom-right
    # corner of the turned sheet was past the default 1.0 crop, so contours
    # stopped about 180 px short of that corner. 2.6 reaches the frame
    # (same pad as Sundance / Caledonia / 49° North after a half turn).
    "alpental": 2.6,
    # Big Sky Resort (facing 275.5, 35° CCW). The turned sheet's corners
    # reach past the default 1.0 crop, so contours and the tree wash need
    # the wider pad used after a turn (Sundance / Bear Mountain).
    "big-sky-resort": 2.6,
    # Vail (facing 109.8, plan 15° CW from the previous sheet). The turned
    # sheet's corners reach past the default 1.0 crop, so contours and the
    # tree wash need the wider pad used after a turn (Big Sky / Sundance /
    # Bear Mountain). 2.6 is unchanged.
    "vail": 2.6,
    # Ski Apache, zoomed to frame_scale 0.91. The top-right corner of the
    # wider sheet sat past the default 1.0 crop (contours stopped about
    # 50 px short of that corner). 1.8 reaches it (Sun Peaks / Fernie).
    "ski-apache": 1.8,
    # job 20261116lov
    "loveland-basin-ski-area": 2.6,
    # job 20261127asmpad
    "aspen-mountain": 1.8,
    # Hunter Mountain bird's-eye, bottom-right: the default 1.0 crop ends on a
    # diagonal across the lower right of the frame, so the tree wash (and the
    # contours) stopped short there.
    "hunter-mountain": 2.6,
    # Crystal Mountain, Washington. The bird's-eye tree canvas used to stop
    # near paper y=-20. Above that, the default 1.0 crop's west edge is the
    # top-right of the sheet: forest exists in the data but the raster ends,
    # so a taller wash was bare from about x=960 out to the frame. 2.6 brings
    # the elevation, forest map and canopy past paper y=-65. Facing and the
    # 25° camera stay locked. Plan view is unchanged.
    "crystal-mountain-washington": 2.6,
}



# Hills whose bird's-eye DEM skips MRDEM. Sugarloaf (Maine, facing 191):
# MRDEM is blank south and east of the border, about a third of the crop,
# which is the top and middle-left of the sheet, so no contours drew there.
# Okemo Mountain (Vermont, facing 305.79): MRDEM is blank on the east
# side of the crop (the front of the bird's-eye), about 43% of the
# raster, including 39% of the trail points. raster_has_relief still
# passed (57% valid). Copernicus covers the whole box.
DEM_COPERNICUS = {"sugarloaf", "okemo-mountain"}


def wide_box(runs, lifts):
    """DEM crop about 3x the run extent, so topo continues past the frame."""
    pts = [p for item in runs + lifts for line in item["lines"] for p in line]
    lons = [p[0] for p in pts]
    lats = [p[1] for p in pts]
    span_lon = max(lons) - min(lons)
    span_lat = max(lats) - min(lats)
    pad = 1.0
    if GEOM is not None:
        for slug, extra in DEM_PAD.items():
            if GEOM.name.startswith(slug):
                pad = extra
                break
    pad_lon = span_lon * pad
    pad_lat = span_lat * pad
    return min(lons) - pad_lon, min(lats) - pad_lat, max(lons) + pad_lon, max(lats) + pad_lat


def raster_has_relief(path):
    """True when the clip is a real surface, not a nodata field with a few edge values."""
    if not path.exists() or path.stat().st_size < 1000:
        return False
    ds = gdal.Open(str(path))
    if ds is None:
        return False
    band = ds.GetRasterBand(1)
    nodata = band.GetNoDataValue()
    w, h = band.XSize, band.YSize
    raw = band.ReadRaster(0, 0, w, h, w, h, gdal.GDT_Float32) if w and h else None
    ds = None
    if not raw:
        return False
    vals = struct.unpack(f"<{w * h}f", raw)
    valid = 0
    low = None
    high = None
    for z in vals:
        if z != z or z < -100:
            continue
        if nodata is not None and z == nodata:
            continue
        valid += 1
        if low is None or z < low:
            low = z
        if high is None or z > high:
            high = z
    # A Canada clip is full of relief. A miss outside that raster can still
    # report a range from a handful of pixels, and that is not drawable.
    if valid < 200 or valid < (w * h) * 0.5 or low is None:
        return False
    return (high - low) >= 2


def copernicus_sources(box):
    """One-degree Copernicus GLO-30 tiles that cover a lon/lat box."""
    minlon, minlat, maxlon, maxlat = box
    urls = []
    lat = math.floor(minlat)
    while lat <= math.floor(maxlat):
        lon = math.floor(minlon)
        while lon <= math.floor(maxlon):
            ns = "N" if lat >= 0 else "S"
            ew = "E" if lon >= 0 else "W"
            name = "Copernicus_DSM_COG_10_%s%02d_00_%s%03d_00_DEM" % (ns, abs(lat), ew, abs(lon))
            url = "/vsicurl/https://copernicus-dem-30m.s3.eu-central-1.amazonaws.com/%s/%s.tif" % (name, name)
            probe = gdal.Open(url)
            if probe is not None:
                urls.append(url)
                probe = None
            lon += 1
        lat += 1
    return urls


def ensure_dem(box):
    if raster_has_relief(DEM):
        return
    minlon, minlat, maxlon, maxlat = box
    # Europe sits east of 35°W. Canada and the United States still try MRDEM first.
    # MRDEM stops a little past the border. A hill in DEM_COPERNICUS goes
    # straight to Copernicus, which covers both sides.
    if minlon <= -35 and not (GEOM is not None and GEOM.name[: -len("-geom.json")] in DEM_COPERNICUS):
        src = "/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/mrdem-30/mrdem-30-dtm.tif"
        try:
            gdal.Warp(
                str(DEM),
                src,
                format="GTiff",
                outputBounds=[minlon, minlat, maxlon, maxlat],
                outputBoundsSRS="EPSG:4326",
                dstSRS="EPSG:4326",
                xRes=0.00035,
                yRes=0.00035,
                resampleAlg="bilinear",
            )
            if raster_has_relief(DEM):
                return
        except Exception as err:
            print("mrdem failed", err)
        if DEM.exists():
            DEM.unlink()
    urls = copernicus_sources(box)
    if not urls:
        raise SystemExit("no dem tiles")
    gdal.Warp(
        str(DEM),
        urls,
        format="GTiff",
        outputBounds=[minlon, minlat, maxlon, maxlat],
        outputBoundsSRS="EPSG:4326",
        dstSRS="EPSG:4326",
        xRes=0.00035,
        yRes=0.00035,
        resampleAlg="bilinear",
    )


def read_grid():
    ds = gdal.Open(str(DEM))
    band = ds.GetRasterBand(1)
    w, h = band.XSize, band.YSize
    nodata = band.GetNoDataValue()
    gt = ds.GetGeoTransform()
    raw = band.ReadRaster(0, 0, w, h, w, h, gdal.GDT_Float32)
    vals = struct.unpack(f"<{w * h}f", raw)
    arr = []
    for r in range(h):
        row = []
        for c in range(w):
            z = vals[r * w + c]
            if (nodata is not None and z == nodata) or z < -100 or z != z:
                z = float("nan")
            row.append(z)
        arr.append(row)
    for _ in range(6):
        nxt = [row[:] for row in arr]
        missing = False
        for r in range(h):
            for c in range(w):
                if arr[r][c] == arr[r][c]:
                    continue
                missing = True
                acc = cnt = 0.0
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    rr, cc = r + dr, c + dc
                    if 0 <= rr < h and 0 <= cc < w and arr[rr][cc] == arr[rr][cc]:
                        acc += arr[rr][cc]
                        cnt += 1
                if cnt:
                    nxt[r][c] = acc / cnt
        arr = nxt
        if not missing:
            break
    # One light blur so ridge lines don't chatter on 30 m noise.
    blurred = [row[:] for row in arr]
    for r in range(1, h - 1):
        for c in range(1, w - 1):
            acc = 0.0
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    acc += arr[r + dr][c + dc]
            blurred[r][c] = acc / 9.0
    return blurred, gt


def sample(arr, gt, lon, lat):
    col = (lon - gt[0]) / gt[1]
    row = (lat - gt[3]) / gt[5]
    h, w = len(arr), len(arr[0])
    if col < 0 or row < 0 or col >= w - 1 or row >= h - 1:
        return None
    c0, r0 = int(col), int(row)
    fx, fy = col - c0, row - r0
    vals = [
        arr[r0][c0],
        arr[r0][c0 + 1],
        arr[r0 + 1][c0],
        arr[r0 + 1][c0 + 1],
    ]
    if any(v != v for v in vals):
        return None
    return (
        vals[0] * (1 - fx) * (1 - fy)
        + vals[1] * fx * (1 - fy)
        + vals[2] * (1 - fx) * fy
        + vals[3] * fx * fy
    )


def default_facing(arr, gt, runs):
    """Facing in radians for a hill that has no hand-set camera.

    Points toward the flattest side, the side that shows the most runs, using
    the same weighting as the plan map. build() still runs orient() on this
    result so the summit sits away from the viewer. Cypress and Grass
    Mountain are hand-set to 0 (look north) and do not use this path.
    """
    return fall_line(arr, gt, runs)


def fall_line(arr, gt, runs):
    h = len(arr)
    midlat = gt[3] + (h * gt[5]) / 2
    cos = math.cos(midlat * math.pi / 180)
    vx = vy = wt = 0.0
    for run in runs:
        for line in run["lines"]:
            prev = None
            for lon, lat in line:
                z = sample(arr, gt, lon, lat)
                cur = (lon, lat, z)
                if prev and prev[2] is not None and z is not None and abs(prev[2] - z) > 1:
                    if prev[2] > z:
                        a, b = prev, cur
                    else:
                        a, b = cur, prev
                    dx = (b[0] - a[0]) * 111320 * cos
                    dy = (b[1] - a[1]) * 110540
                    length = math.hypot(dx, dy)
                    if length > 1:
                        vx += dx
                        vy += dy
                        wt += length
                prev = cur
    if wt < 1:
        return 0.0
    return math.atan2(-vx / wt, -vy / wt)


def marching_contours(arr, gt, interval):
    h, w = len(arr), len(arr[0])
    flat = [arr[r][c] for r in range(h) for c in range(w) if arr[r][c] == arr[r][c]]
    if len(flat) < 10:
        return []
    z0 = interval * math.ceil((min(flat) + 0.01) / interval)
    z1 = interval * math.floor((max(flat) - 0.01) / interval)
    levels = []
    level = z0
    while level <= z1 + 0.01:
        levels.append(level)
        level += interval
    buckets = {lv: [] for lv in levels}

    def edge_point(va, vb, c0, r0, c1, r1, elev):
        if va == vb or (va < elev) == (vb < elev):
            return None
        t = (elev - va) / (vb - va)
        lon0 = gt[0] + c0 * gt[1]
        lat0 = gt[3] + r0 * gt[5]
        lon1 = gt[0] + c1 * gt[1]
        lat1 = gt[3] + r1 * gt[5]
        return (lon0 + (lon1 - lon0) * t, lat0 + (lat1 - lat0) * t)

    for r in range(h - 1):
        for c in range(w - 1):
            cell = (arr[r][c], arr[r][c + 1], arr[r + 1][c + 1], arr[r + 1][c])
            if any(v != v for v in cell):
                continue
            lo, hi = min(cell), max(cell)
            for elev in levels:
                if elev < lo or elev > hi:
                    continue
                hits = []
                corners = (
                    (0, 1, c, r, c + 1, r),
                    (1, 2, c + 1, r, c + 1, r + 1),
                    (2, 3, c + 1, r + 1, c, r + 1),
                    (3, 0, c, r + 1, c, r),
                )
                for a, b, c0, r0, c1, r1 in corners:
                    pt = edge_point(cell[a], cell[b], c0, r0, c1, r1, elev)
                    if pt:
                        hits.append(pt)
                if len(hits) == 2:
                    buckets[elev].append(hits)
                elif len(hits) == 4:
                    mid = sum(cell) / 4
                    if (cell[0] >= elev) == (mid >= elev):
                        buckets[elev].append([hits[0], hits[1]])
                        buckets[elev].append([hits[2], hits[3]])
                    else:
                        buckets[elev].append([hits[0], hits[3]])
                        buckets[elev].append([hits[1], hits[2]])
    lines = []
    for elev, segs in buckets.items():
        lines.extend((elev, line) for line in stitch(segs) if len(line) >= 2)
    return lines


def stitch(segments):
    def key(p):
        return (round(p[0], 5), round(p[1], 5))

    links = {}
    for a, b in segments:
        ka, kb = key(a), key(b)
        if ka == kb:
            continue
        links.setdefault(ka, []).append(kb)
        links.setdefault(kb, []).append(ka)
    used = set()

    def edge(a, b):
        return (a, b) if a <= b else (b, a)

    lines = []
    for start in list(links):
        for nxt in links[start]:
            if edge(start, nxt) in used:
                continue
            path = [start]
            prev, cur = start, nxt
            used.add(edge(prev, cur))
            path.append(cur)
            while True:
                choices = [n for n in links.get(cur, []) if edge(cur, n) not in used]
                if not choices:
                    break
                nxt = choices[0]
                used.add(edge(cur, nxt))
                prev, cur = cur, nxt
                path.append(cur)
                if cur == start:
                    break
            if len(path) >= 2:
                lines.append([(p[0], p[1]) for p in path])
    return lines


def _path_dist(pts):
    dist = [0.0] * len(pts)
    for i in range(1, len(pts)):
        dist[i] = dist[i - 1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    return dist


def solid_flags(flags, pts, min_run=None, keep_visible=None):
    """Hold visibility so a contour is not chopped into dashes.

    A one-sample spike is skyline noise. A hidden gap or a visible piece
    shorter than the hold is not a real change either: short gaps stay
    drawn, short pieces stay hidden, and a long occluded run ends where
    it actually goes behind the nearer slope. The hold is MIN_RUN unless
    a hill asks for a longer contour join.

    keep_visible, when set, is the shortest visible piece the hold may
    hide. A longer join then only fills hidden gaps; it does not also
    erase the drawn pieces between them.
    """
    hold = MIN_RUN if min_run is None else min_run
    n = len(flags)
    if n < 2:
        return flags
    flags = list(flags)
    if n >= 3:
        cleaned = flags[:]
        for i in range(1, n - 1):
            if flags[i - 1] == flags[i + 1] and flags[i] != flags[i - 1]:
                cleaned[i] = flags[i - 1]
        flags = cleaned
    dist = _path_dist(pts)
    for _ in range(8):
        runs = []
        start = 0
        for i in range(1, n + 1):
            if i == n or flags[i] != flags[start]:
                left = dist[start - 1] if start > 0 else dist[0]
                right = dist[i] if i < n else dist[n - 1]
                runs.append((start, i, flags[start], right - left))
                start = i
        changed = False
        new = flags[:]
        for ri, (s, e, flag, length) in enumerate(runs):
            limit = keep_visible if (keep_visible is not None and not flag) else hold
            if length >= limit:
                continue
            left = runs[ri - 1] if ri else None
            right = runs[ri + 1] if ri + 1 < len(runs) else None
            if left and right and left[2] == right[2]:
                adopt = left[2]
            elif left and right:
                adopt = left[2] if left[3] >= right[3] else right[2]
            elif left and left[3] >= hold:
                adopt = left[2]
            elif right and right[3] >= hold:
                adopt = right[2]
            else:
                continue
            if adopt != flag:
                for i in range(s, e):
                    new[i] = adopt
                changed = True
        flags = new
        if not changed:
            break
    return flags


class DepthGrid:
    """Nearest terrain depth in screen cells. One hill opts in."""

    def __init__(self, cell, tol, reach):
        self.cell = float(cell)
        self.tol = float(tol)
        self.reach = float(reach)
        self.origin = -260.0
        self.n = int((1000.0 + 520.0) / self.cell) + 3
        self.near = [1e9] * (self.n * self.n)
        self.filled = 0
        self.rad = int(self.reach / self.cell)

    def _idx(self, ix, iy):
        if ix < 0 or iy < 0 or ix >= self.n or iy >= self.n:
            return None
        return iy * self.n + ix

    def add(self, px, py, yr):
        ix = int((px - self.origin) / self.cell)
        iy = int((py - self.origin) / self.cell)
        i = self._idx(ix, iy)
        if i is None:
            return
        if yr < self.near[i]:
            if self.near[i] >= 1e9:
                self.filled += 1
            self.near[i] = yr

    def nearest(self, px, py):
        ix = int((px - self.origin) / self.cell)
        iy = int((py - self.origin) / self.cell)
        best = 1e9
        reach2 = self.reach * self.reach
        for dy in range(-self.rad, self.rad + 1):
            for dx in range(-self.rad, self.rad + 1):
                cx = self.origin + (ix + dx + 0.5) * self.cell
                cy = self.origin + (iy + dy + 0.5) * self.cell
                if (cx - px) * (cx - px) + (cy - py) * (cy - py) > reach2:
                    continue
                i = self._idx(ix + dx, iy + dy)
                if i is None:
                    continue
                if self.near[i] < best:
                    best = self.near[i]
        return best


def _refine_run_depth(samples, grid):
    """Hide a run where it crosses a ridge the column skyline missed.

    Points are added only where that hide starts or stops, so a run that
    stays in view keeps the vertices it already had.
    """

    def behind(px, py, yr):
        near = grid.nearest(px, py)
        return near < 1e8 and yr - near >= grid.tol

    out = []
    for i, (px, py, yr, sky) in enumerate(samples):
        hide = sky or behind(px, py, yr)
        if not out:
            out.append((px, py, yr, hide))
            continue
        ax, ay, ayr, ah = out[-1]
        if ah and hide:
            out.append((px, py, yr, hide))
            continue
        dist = math.hypot(px - ax, py - ay)
        steps = max(1, int(dist / 6.0))
        mids = []
        crossed = False
        for k in range(1, steps):
            t = k / steps
            x = ax + (px - ax) * t
            y = ay + (py - ay) * t
            z = ayr + (yr - ayr) * t
            h = behind(x, y, z)
            if h != ah:
                crossed = True
            mids.append((x, y, z, h))
        if crossed or hide != ah:
            out.extend(mids)
        out.append((px, py, yr, hide))
    return out


def _horizon_runs(marked):
    """Consecutive samples this pass hid, one run per contour."""
    by_chunk = {}
    for ci, pi in marked:
        by_chunk.setdefault(ci, []).append(pi)
    runs = []
    for ci, pis in by_chunk.items():
        pis.sort()
        start = pis[0]
        prev = pis[0]
        for pi in pis[1:]:
            if pi == prev + 1:
                prev = pi
                continue
            runs.append((ci, start, prev))
            start = prev = pi
        runs.append((ci, start, prev))
    return runs


def _drawn_segment_index(chunks, cell=24.0):
    """Grid of segments the horizon has left drawn. Hide flags are current."""
    segs = []
    grid = {}
    for ci, chunk in enumerate(chunks):
        for i in range(len(chunk) - 1):
            a = chunk[i]
            b = chunk[i + 1]
            if a[3] or b[3]:
                continue
            sid = len(segs)
            segs.append((ci, min(a[2], b[2]), a[:2], b[:2]))
            x0, x1 = (a[0], b[0]) if a[0] <= b[0] else (b[0], a[0])
            y0, y1 = (a[1], b[1]) if a[1] <= b[1] else (b[1], a[1])
            for gx in range(int(x0 // cell), int(x1 // cell) + 1):
                for gy in range(int(y0 // cell), int(y1 // cell) + 1):
                    grid.setdefault((gx, gy), []).append(sid)
    return segs, grid, cell


def _dip_crosses_nearer(chunks, ci, start, end, segs, grid, cell, gap=15.0):
    """True when drawing this hidden dip would cross a nearer contour."""
    chunk = chunks[ci]
    lo = max(0, start - 1)
    hi = min(len(chunk) - 1, end + 1)
    pts = [chunk[k][:2] for k in range(lo, hi + 1)]
    if len(pts) < 2:
        return False
    dip_near = min(chunk[k][2] for k in range(start, end + 1))
    seen = set()
    for a, b in zip(pts, pts[1:]):
        x0, x1 = (a[0], b[0]) if a[0] <= b[0] else (b[0], a[0])
        y0, y1 = (a[1], b[1]) if a[1] <= b[1] else (b[1], a[1])
        for gx in range(int(x0 // cell), int(x1 // cell) + 1):
            for gy in range(int(y0 // cell), int(y1 // cell) + 1):
                for sid in grid.get((gx, gy), ()):
                    if sid in seen:
                        continue
                    seen.add(sid)
                    oc, onear, c, d = segs[sid]
                    if oc == ci or onear + gap > dip_near:
                        continue
                    if _seg_cross(a, b, c, d):
                        return True
    return False


def _release_short_horizon_runs(chunks, marked, min_run, no_cross=False, limit_to=None):
    """Put a dip back if it stayed below the crest for fewer than min_run samples.

    no_cross keeps the dip hidden when drawing it would cross a nearer
    contour. That is the same test as CONTOUR_NO_CROSS, for this join.
    limit_to(px, py), when set, applies that keep only to a dip that lies
    entirely inside the band. A dip outside it is drawn back, as before.
    """
    released = []
    skipped = 0
    segs = grid = cell = None
    pending = []
    for ci, start, end in _horizon_runs(marked):
        if end - start + 1 >= min_run:
            continue
        pending.append((end - start, ci, start, end))
    # Shortest first. An accepted dip then blocks a later one.
    pending.sort()
    if no_cross:
        segs, grid, cell = _drawn_segment_index(chunks)
    for _length, ci, start, end in pending:
        if no_cross and _dip_crosses_nearer(chunks, ci, start, end, segs, grid, cell):
            chunk = chunks[ci]
            in_band = limit_to is None or all(
                limit_to(chunk[pi][0], chunk[pi][1]) for pi in range(start, end + 1)
            )
            if in_band:
                skipped += 1
                continue
        released.append((ci, start, end))
        chunk = chunks[ci]
        for pi in range(start, end + 1):
            px, py, yr, _hide = chunk[pi]
            chunk[pi] = (px, py, yr, False)
        if no_cross:
            for pi in range(max(0, start - 1), min(len(chunk) - 1, end + 1)):
                a = chunk[pi]
                b = chunk[pi + 1]
                if a[3] or b[3]:
                    continue
                sid = len(segs)
                segs.append((ci, min(a[2], b[2]), a[:2], b[:2]))
                x0, x1 = (a[0], b[0]) if a[0] <= b[0] else (b[0], a[0])
                y0, y1 = (a[1], b[1]) if a[1] <= b[1] else (b[1], a[1])
                for gx in range(int(x0 // cell), int(x1 // cell) + 1):
                    for gy in range(int(y0 // cell), int(y1 // cell) + 1):
                        grid.setdefault((gx, gy), []).append(sid)
    if no_cross:
        print("release_nocross", "skipped", skipped, "released", len(released))


def apply_floating_horizon(chunks, col_of, tol, min_run=None, hide_at=None, release_no_cross=False, release_limit=None):
    """Hide the far face where a nearer contour already crests that column.

    Samples walk from the camera outward. Each column keeps the highest
    drawn sample. A later sample more than tol pixels below it is hidden.
    A drawn segment fills the columns between its vertices.

    min_run, when set, keeps that hide only for a run of at least that
    many consecutive samples. A shorter dip stays drawn. The crest is
    unchanged: a sample below it never raises the horizon. Skyline hides
    are left as they are.

    hide_at(px, py), when set, limits the hide to that screen band. A
    sample outside the band stays drawn and can still raise the crest.
    """
    columns = col_of(1e9) + 1
    horizon = [1e9] * columns
    order = []
    for ci, chunk in enumerate(chunks):
        for pi, (_px, _py, yr, hide) in enumerate(chunk):
            if not hide:
                order.append((yr, ci, pi))
    order.sort()
    drawn_at = set()
    use_run = min_run is not None and min_run > 1
    marked = [] if use_run else None
    for _yr, ci, pi in order:
        px, py, yr, hide = chunks[ci][pi]
        if hide:
            continue
        col = col_of(px)
        top = horizon[col]
        if top < 1e8 and py > top + tol and (hide_at is None or hide_at(px, py)):
            chunks[ci][pi] = (px, py, yr, True)
            if use_run:
                marked.append((ci, pi))
            continue
        drawn_at.add((ci, pi))
        if py < horizon[col]:
            horizon[col] = py
        chunk = chunks[ci]
        for ni in (pi - 1, pi + 1):
            if (ci, ni) not in drawn_at:
                continue
            ax, ay = chunk[ni][0], chunk[ni][1]
            if math.hypot(px - ax, py - ay) > 26.0:
                continue
            span = col_of(ax) - col
            if abs(span) < 2:
                continue
            step = 1 if span > 0 else -1
            for k in range(1, abs(span)):
                cy = py + (ay - py) * (k / abs(span))
                c = col + step * k
                if cy < horizon[c]:
                    horizon[c] = cy
    if use_run:
        _release_short_horizon_runs(chunks, marked, min_run, release_no_cross, release_limit)


def _join_blocked(chunks, hold, keep_visible, base_hold=None, limit_to=None):
    """Per-chunk flags where a hold may not bridge across a contour.

    The base pass uses MIN_RUN, unless base_hold is set. base_hold 0 keeps
    the raw hidden samples, so the ordinary 12 px hold is tested too.
    A gap the hold fills stays filled only when the bridged piece crosses
    no contour drawn by the base pass. A gap that would cross one is a
    back face showing through a ridge, so it stays hidden.
    limit_to(px, py), when set, keeps that block inside the band. A sample
    outside it uses the ordinary hold, so the rest of the sheet is unchanged.
    """
    from shapely.geometry import LineString
    from shapely.strtree import STRtree

    base_flags = []
    segs = []
    owner = []
    for ci, chunk in enumerate(chunks):
        raw = [hide for (_px, _py, _yr, hide) in chunk]
        if base_hold == 0:
            base = list(raw)
        else:
            base = solid_flags(raw, chunk, MIN_RUN if base_hold is None else base_hold)
        base_flags.append(base)
        run = []
        for (px, py, _yr, _h), flag in zip(chunk, base):
            if flag:
                if len(run) >= 2:
                    segs.append(LineString(run))
                    owner.append(ci)
                run = []
            else:
                run.append((px, py))
        if len(run) >= 2:
            segs.append(LineString(run))
            owner.append(ci)
    tree = STRtree(segs) if segs else None
    out = []
    cands = []
    for ci, chunk in enumerate(chunks):
        raw = [hide for (_px, _py, _yr, hide) in chunk]
        joined = solid_flags(raw, chunk, hold, keep_visible)
        base = base_flags[ci]
        n = len(chunk)
        i = 0
        while i < n:
            if base[i] and not joined[i]:
                j = i
                while j < n and base[j] and not joined[j]:
                    j += 1
                lo, hi = max(i - 1, 0), min(j, n - 1)
                pts = [(chunk[k][0], chunk[k][1]) for k in range(lo, hi + 1)]
                if len(pts) >= 2:
                    cands.append((LineString(pts), ci, i, j))
                i = j
            else:
                i += 1
        out.append(joined)
    # Shortest bridges first. An accepted bridge also blocks a later one,
    # so two filled gaps cannot cross each other either.
    cands.sort(key=lambda c: c[0].length)
    cell = 40.0
    grid = {}
    blocked = 0
    for bridge, ci, i, j in cands:
        bad = False
        if tree is not None:
            for k in tree.query(bridge):
                if owner[k] != ci and bridge.crosses(segs[k]):
                    bad = True
                    break
        x0, y0, x1, y1 = bridge.bounds
        keys = [(gx, gy) for gx in range(int(x0 // cell), int(x1 // cell) + 1) for gy in range(int(y0 // cell), int(y1 // cell) + 1)]
        if not bad:
            seen_ids = set()
            for key in keys:
                for other, oc in grid.get(key, ()):
                    if id(other) in seen_ids or oc == ci:
                        continue
                    seen_ids.add(id(other))
                    if bridge.crosses(other):
                        bad = True
                        break
                if bad:
                    break
        if bad:
            for m in range(i, j):
                out[ci][m] = True
            blocked += 1
        else:
            for key in keys:
                grid.setdefault(key, []).append((bridge, ci))
    if limit_to is not None:
        for ci, chunk in enumerate(chunks):
            raw = [hide for (_px, _py, _yr, hide) in chunk]
            plain = solid_flags(raw, chunk, hold, keep_visible)
            for i, (px, py, _yr, _h) in enumerate(chunk):
                if not limit_to(px, py):
                    out[ci][i] = plain[i]
    print("join_blocked", blocked)
    return out


def contour_lines(chunks, min_run=None, min_draw=None, keep_visible=None, no_cross=False, cross_base=None, limit_to=None, lock=None):
    """Visible runs after the short-gap hold. One entry per drawn stroke."""
    hold = MIN_RUN if min_run is None else min_run
    draw_at = hold if min_draw is None else min_draw
    drawn = []
    seen = set()
    kept = 0
    pre = _join_blocked(chunks, hold, keep_visible, cross_base, limit_to) if no_cross else None
    for ci, chunk in enumerate(chunks):
        if pre is not None:
            flags = pre[ci]
        else:
            flags = solid_flags([hide for (_px, _py, _yr, hide) in chunk], chunk, hold, keep_visible)
        if lock is not None:
            flags = lock(ci, chunk, flags)
        part = []
        depth = None

        def flush_part():
            nonlocal part, depth, kept
            if len(part) >= 2:
                length = 0.0
                for a, b in zip(part, part[1:]):
                    length += math.hypot(b[0] - a[0], b[1] - a[1])
                # A piece shorter than the draw length is the same flicker,
                # drawn as a dot. The draw length is the hold, unless a hill
                # keeps a longer join and still draws a real short ring.
                if length < draw_at:
                    part = []
                    depth = None
                    return
                sig = tuple((round(p[0], 1), round(p[1], 1)) for p in part)
                rev = tuple(reversed(sig))
                if sig not in seen and rev not in seen:
                    seen.add(sig)
                    drawn.append((depth, part))
                    kept += len(part)
            part = []
            depth = None

        for (px, py, yr, _hide), flag in zip(chunk, flags):
            if flag:
                flush_part()
                continue
            if depth is None:
                depth = yr
            part.append((px, py))
        flush_part()
    return drawn, kept


def _seg_cross(a, b, c, d):
    def o(p, q, r):
        return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    return o(a, b, c) * o(a, b, d) < 0 and o(c, d, a) * o(c, d, b) < 0


def join_clear_gaps(chunks, hold, max_gap, keep_visible=None):
    """Draw a hidden gap again when drawing it would cross no visible contour.

    Two contours of different heights can never both be seen at one screen
    point, so a gap that would cross a drawn contour is a real hide behind
    a nearer ridge and stays hidden. A gap that crosses nothing is a graze
    and is drawn, so the line stays one stroke without clipping a ridge.
    Only interior gaps up to max_gap px, between two drawn pieces of the
    same contour, are tested.
    """
    cell = 20.0
    grid = {}
    flags_all = []
    for ci, chunk in enumerate(chunks):
        flags = solid_flags([h for (_x, _y, _z, h) in chunk], chunk, hold, keep_visible)
        flags_all.append(flags)
        for pi in range(len(chunk) - 1):
            if flags[pi] or flags[pi + 1]:
                continue
            a = chunk[pi][:2]
            b = chunk[pi + 1][:2]
            for gx in range(int(min(a[0], b[0]) // cell), int(max(a[0], b[0]) // cell) + 1):
                for gy in range(int(min(a[1], b[1]) // cell), int(max(a[1], b[1]) // cell) + 1):
                    grid.setdefault((gx, gy), []).append((ci, pi, a, b))

    def crosses(ci, base, pts):
        for k in range(len(pts) - 1):
            a, b = pts[k], pts[k + 1]
            for gx in range(int(min(a[0], b[0]) // cell), int(max(a[0], b[0]) // cell) + 1):
                for gy in range(int(min(a[1], b[1]) // cell), int(max(a[1], b[1]) // cell) + 1):
                    for oc, opi, c, d in grid.get((gx, gy), ()):
                        if oc == ci and abs(opi - (base + k)) <= 1:
                            continue
                        if _seg_cross(a, b, c, d):
                            return True
        return False

    joined = 0
    for ci, chunk in enumerate(chunks):
        flags = flags_all[ci]
        n = len(flags)
        i = 0
        while i < n:
            if not flags[i]:
                i += 1
                continue
            s = i
            while i < n and flags[i]:
                i += 1
            e = i
            if s == 0 or e >= n:
                continue
            pts = [p[:2] for p in chunk[s - 1:e + 1]]
            length = sum(math.hypot(q[0] - p[0], q[1] - p[1]) for p, q in zip(pts, pts[1:]))
            if length > max_gap or crosses(ci, s - 1, pts):
                continue
            for pi in range(s, e):
                px, py, yr, _h = chunk[pi]
                chunk[pi] = (px, py, yr, False)
            joined += 1
    return joined


def zbuf_at(zbuf, px, py):
    """Nearest DEM depth (smaller yr is nearer) at this sheet pixel."""
    n = zbuf.shape[0]
    x = int(round(px / 1000.0 * (n - 1)))
    y = int(round(py / 1000.0 * (n - 1)))
    if x < 0 or y < 0 or x >= n or y >= n:
        return None
    d = float(zbuf[y, x])
    if d < 1e8:
        return d
    best = None
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            xx, yy = x + dx, y + dy
            if xx < 0 or yy < 0 or xx >= n or yy >= n:
                continue
            v = float(zbuf[yy, xx])
            if v < 1e8 and (best is None or v < best):
                best = v
    return best


def _zbuf_tri(zbuf, pts):
    """Paint one DEM triangle. Nearest depth wins. Returns True if it drew."""
    import numpy as np

    (x0, y0, d0), (x1, y1, d1), (x2, y2, d2) = pts
    xs = (x0, x1, x2)
    ys = (y0, y1, y2)
    if max(xs) < -20 or min(xs) > 1020 or max(ys) < -20 or min(ys) > 1020:
        return False
    n = zbuf.shape[0]

    def to_f(v):
        return v / 1000.0 * (n - 1)

    fx = [to_f(v) for v in xs]
    fy = [to_f(v) for v in ys]
    minx = max(0, int(math.floor(min(fx))))
    maxx = min(n - 1, int(math.ceil(max(fx))))
    miny = max(0, int(math.floor(min(fy))))
    maxy = min(n - 1, int(math.ceil(max(fy))))
    if minx > maxx or miny > maxy:
        return False
    ax, ay = fx[0], fy[0]
    bx, by = fx[1] - ax, fy[1] - ay
    cx, cy = fx[2] - ax, fy[2] - ay
    den = bx * cy - by * cx
    if abs(den) < 1e-8:
        return False
    width = maxx - minx + 1
    height = maxy - miny + 1
    if width * height > 40000:
        return False
    inv = 1.0 / den
    jj = np.arange(minx, maxx + 1, dtype=np.float64) + 0.5
    ii = np.arange(miny, maxy + 1, dtype=np.float64) + 0.5
    gx = jj[None, :] - ax
    gy = ii[:, None] - ay
    v = (gx * cy - gy * cx) * inv
    w = (gy * bx - gx * by) * inv
    u = 1.0 - v - w
    mask = (u >= -0.02) & (v >= -0.02) & (w >= -0.02)
    if not mask.any():
        return False
    depth = u * d0 + v * d1 + w * d2
    sub = zbuf[miny : maxy + 1, minx : maxx + 1]
    nearer = mask & (depth < sub)
    sub[nearer] = depth[nearer]
    return True


def dem_zbuffer(arr, gt, paper, project_xy, metres, rot):
    """2000px depth buffer of the whole DEM at this camera. Smaller yr is nearer."""
    import numpy as np

    h, w = len(arr), len(arr[0])
    pxs = [None] * (h * w)
    pys = [None] * (h * w)
    yrs = [None] * (h * w)
    for r in range(h):
        lat = gt[3] + r * gt[5]
        row = r * w
        for c in range(w):
            z = arr[r][c]
            if z != z:
                continue
            lon = gt[0] + c * gt[1]
            xr, yr = rot(*metres(lon, lat))
            px, py = paper(*project_xy(xr, yr, z))
            i = row + c
            pxs[i] = px
            pys[i] = py
            yrs[i] = yr
    zbuf = np.full((ZBUF_N, ZBUF_N), np.inf, np.float64)
    tris = 0
    for r in range(h - 1):
        for c in range(w - 1):
            corners = (r * w + c, r * w + c + 1, (r + 1) * w + c, (r + 1) * w + c + 1)
            if any(pxs[i] is None for i in corners):
                continue
            i00, i10, i01, i11 = corners
            for tri in ((i00, i10, i01), (i10, i11, i01)):
                pts = [(pxs[i], pys[i], yrs[i]) for i in tri]
                if _zbuf_tri(zbuf, pts):
                    tris += 1
    covered = int(np.isfinite(zbuf).sum())
    print("zbuf", "n", ZBUF_N, "tris", tris, "covered", covered)
    return zbuf


def _split_farther_crossings(chunks, gap=15.0, limit_to=None):
    """Break a drawn segment that crosses a nearer contour.

    One hidden midpoint drops that segment and leaves the samples on
    either side drawn, so the neighbouring pieces stay. The 12 px hold
    may try to close the gap; CONTOUR_NO_CROSS with a raw base refuses
    the close when the piece still crosses.
    """
    cell = 24.0
    indexed = []
    grid = {}
    for ci, chunk in enumerate(chunks):
        for i in range(len(chunk) - 1):
            a = chunk[i]
            b = chunk[i + 1]
            if a[3] or b[3]:
                continue
            sid = len(indexed)
            indexed.append((ci, i, min(a[2], b[2]), a[:2], b[:2]))
            x0, x1 = (a[0], b[0]) if a[0] <= b[0] else (b[0], a[0])
            y0, y1 = (a[1], b[1]) if a[1] <= b[1] else (b[1], a[1])
            for gx in range(int(x0 // cell), int(x1 // cell) + 1):
                for gy in range(int(y0 // cell), int(y1 // cell) + 1):
                    grid.setdefault((gx, gy), []).append(sid)
    hit = set()
    for sid, (ci, i, near, a, b) in enumerate(indexed):
        seen = set()
        x0, x1 = (a[0], b[0]) if a[0] <= b[0] else (b[0], a[0])
        y0, y1 = (a[1], b[1]) if a[1] <= b[1] else (b[1], a[1])
        for gx in range(int(x0 // cell), int(x1 // cell) + 1):
            for gy in range(int(y0 // cell), int(y1 // cell) + 1):
                for oid in grid.get((gx, gy), ()):
                    if oid in seen or oid == sid:
                        continue
                    seen.add(oid)
                    oc, _oi, onear, c, d = indexed[oid]
                    if oc == ci or onear + gap > near:
                        continue
                    if _seg_cross(a, b, c, d):
                        mx = (a[0] + b[0]) / 2.0
                        my = (a[1] + b[1]) / 2.0
                        if limit_to is not None and not limit_to(mx, my):
                            continue
                        hit.add((ci, i))
                        break
    for ci, i in sorted(hit, reverse=True):
        chunk = chunks[ci]
        a = chunk[i]
        b = chunk[i + 1]
        mid = ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0, (a[2] + b[2]) / 2.0, True)
        chunk.insert(i + 1, mid)
    return len(hit)


def count_ridge_crossings(chunks, flags, depth_gap=30.0, points=None):
    """Farther drawn segments that cross a nearer drawn contour.

    Returns the farther-segment count and the crossing-pair count.
    A same-slope kink is not counted: the farther segment has to sit at
    least depth_gap metres behind the nearer one.

    points, when a list, also collects one (x, y) screen midpoint per
    crossing pair (the farther segment's midpoint). Counts are unchanged.
    """
    cell = 24.0
    segs = []
    grid = {}
    for ci, (chunk, flag) in enumerate(zip(chunks, flags)):
        for i in range(len(chunk) - 1):
            if flag[i] or flag[i + 1]:
                continue
            a = chunk[i]
            b = chunk[i + 1]
            sid = len(segs)
            segs.append((ci, min(a[2], b[2]), max(a[2], b[2]), a[:2], b[:2]))
            x0, x1 = (a[0], b[0]) if a[0] <= b[0] else (b[0], a[0])
            y0, y1 = (a[1], b[1]) if a[1] <= b[1] else (b[1], a[1])
            for gx in range(int(x0 // cell), int(x1 // cell) + 1):
                for gy in range(int(y0 // cell), int(y1 // cell) + 1):
                    grid.setdefault((gx, gy), []).append(sid)
    pairs = 0
    farther = set()
    seen = set()
    for sid, (ci, near, far, a, b) in enumerate(segs):
        hit = set()
        x0, x1 = (a[0], b[0]) if a[0] <= b[0] else (b[0], a[0])
        y0, y1 = (a[1], b[1]) if a[1] <= b[1] else (b[1], a[1])
        for gx in range(int(x0 // cell), int(x1 // cell) + 1):
            for gy in range(int(y0 // cell), int(y1 // cell) + 1):
                for oid in grid.get((gx, gy), ()):
                    if oid in hit or oid == sid:
                        continue
                    hit.add(oid)
                    oc, onear, ofar, c, d = segs[oid]
                    if oc == ci:
                        continue
                    pair = (sid, oid) if sid < oid else (oid, sid)
                    if pair in seen or not _seg_cross(a, b, c, d):
                        continue
                    seen.add(pair)
                    if far >= ofar and near >= onear + depth_gap:
                        pairs += 1
                        farther.add(sid)
                        if points is not None:
                            points.append(((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0))
                    elif ofar >= far and onear >= near + depth_gap:
                        pairs += 1
                        farther.add(oid)
                        if points is not None:
                            points.append(((c[0] + d[0]) / 2.0, (c[1] + d[1]) / 2.0))
    return len(farther), pairs


# Opt-in crossing-location report (RIDGE_CROSSING_REPORT=1). Off by default;
# it only reads the final contour flags and never changes what is drawn.
# Screen bands are thirds of the 1000-unit sheet; y grows downward.
CROSSING_BANDS = (
    ("top-left", (-400.0, 1000.0 / 3.0), (-400.0, 1000.0 / 3.0)),
    ("top-ridge", (1000.0 / 3.0, 2000.0 / 3.0), (-400.0, 1000.0 / 3.0)),
    ("top-right", (2000.0 / 3.0, 1400.0), (-400.0, 1000.0 / 3.0)),
    ("left-edge", (-400.0, 1000.0 / 3.0), (1000.0 / 3.0, 2000.0 / 3.0)),
    ("centre", (1000.0 / 3.0, 2000.0 / 3.0), (1000.0 / 3.0, 2000.0 / 3.0)),
    ("right-edge", (2000.0 / 3.0, 1400.0), (1000.0 / 3.0, 2000.0 / 3.0)),
    ("bottom-left", (-400.0, 1000.0 / 3.0), (2000.0 / 3.0, 1400.0)),
    ("bottom-centre", (1000.0 / 3.0, 2000.0 / 3.0), (2000.0 / 3.0, 1400.0)),
    ("bottom-right", (2000.0 / 3.0, 1400.0), (2000.0 / 3.0, 1400.0)),
)
CURRENT_SHEET = [None]


def crossing_band(x, y):
    for name, (x0, x1), (y0, y1) in CROSSING_BANDS:
        if x0 <= x < x1 and y0 <= y < y1:
            return name
    return "off-sheet"


def write_crossing_report(hill, chunks, flags, depth_gap=30.0):
    """Write crossing midpoints, bucketed into named screen bands, as JSON.

    Output: $RIDGE_CROSSING_REPORT_DIR (default /tmp/ridge-crossings)/
    <sheet>.json. Each band lists its count and an HORIZON_REGION-style
    {"x": ..., "y": ...} box, so a light-touch job can limit the hide to
    the bands that actually cross.
    """
    pts = []
    segs, pairs = count_ridge_crossings(chunks, flags, depth_gap, points=pts)
    bands = {}
    for x, y in pts:
        name = crossing_band(x, y)
        row = bands.setdefault(name, {"count": 0, "points": []})
        row["count"] += 1
        row["points"].append([round(x, 1), round(y, 1)])
    for name, (x0, x1), (y0, y1) in CROSSING_BANDS:
        if name in bands:
            bands[name]["horizon_region"] = {"x": [[x0, x1]], "y": [[y0, y1]]}
    sheet = CURRENT_SHEET[0] or hill
    out_dir = Path(os.environ.get("RIDGE_CROSSING_REPORT_DIR", "/tmp/ridge-crossings"))
    out_dir.mkdir(parents=True, exist_ok=True)
    payload = {
        "sheet": sheet,
        "hill": hill,
        "depth_gap_m": depth_gap,
        "segments": segs,
        "pairs": pairs,
        "bands": dict(sorted(bands.items(), key=lambda kv: -kv[1]["count"])),
    }
    (out_dir / f"{sheet}.json").write_text(json.dumps(payload, indent=1))
    summary = " ".join(f"{k}={v['count']}" for k, v in payload["bands"].items()) or "none"
    print("ridgecross_report", sheet, "segments", segs, "pairs", pairs, summary, flush=True)


def project_contours(arr, gt, paper, project_xy, metres, rot, horizon_at, col_of, depth_grid=None, float_tol=None, float_min_run=None, float_hide=None, contour_hold=None, tight=None, depth_hide=None, contour_draw=None, contour_keep=None, clear_join=None, zbuf=None, zbuf_tol=None):
    """Contours across the whole DEM. Nearer ground hides the back.

    A point is hidden only when terrain DEPTH_BIAS metres in front of it
    stands above it. The line stops RIDGE_MARGIN pixels under that
    skyline. Coordinates are not moved, and nothing is drawn along the
    skyline. Visibility is then held for MIN_RUN pixels so a facing
    contour stays one solid stroke.

    depth_grid, when set, also hides a point that sits tol metres behind
    the nearest terrain in its screen cell. Hills without an entry leave
    the grid unset, so this test does not run.

    float_tol, when set, runs the floating horizon after the skyline.
    The stroke-weight line count stays the pre-horizon count, so this
    pass does not change run or lift width. float_min_run, when set,
    draws a horizon dip that is shorter than that many samples.
    float_hide(px, py), when set, keeps the hide inside that screen band.

    zbuf, when set, hides a point that sits zbuf_tol metres behind the
    nearest DEM surface at that pixel. Hills without ZBUF_TOL leave it
    unset. The short-gap hold still applies.
    """
    _hill = GEOM.name[: -len("-geom.json")] if GEOM.name.endswith("-geom.json") else ""
    raw = marching_contours(arr, gt, CONTOUR_M_HILL.get(_hill, CONTOUR_M))
    hidden = 0
    chunks = []
    for elev, line in raw:
        if len(line) < 2:
            continue
        chunk = []

        def flush():
            nonlocal chunk
            if len(chunk) >= 2:
                chunks.append(chunk)
            chunk = []

        for lon, lat in line:
            xr, yr = rot(*metres(lon, lat))
            px, py = paper(*project_xy(xr, yr, elev))
            # Samples this far outside the frame still enter occlusion, so a
            # short contour near the edge is judged with the points just past
            # it. The stroke written to the sheet is clipped to the frame and
            # simplified (clip_contours.py). Runs and lifts do not use this.
            if off_sheet(px, py):
                flush()
                continue
            crest, cdepth = horizon_at(yr)
            i = col_of(px)
            # A ridge that covers this column, or the column beside it, hides
            # the point. One-column holes in the silhouette used to let the
            # far slope show through. Only terrain DEPTH_BIAS metres in front
            # counts, and the line stops RIDGE_MARGIN px under that skyline.
            hide = False
            nbin = len(crest)
            for j in (i - 1, i, i + 1):
                if j < 0 or j >= nbin:
                    continue
                top = crest[j]
                if (
                    top < 1e8
                    and yr - cdepth[j] >= DEPTH_BIAS
                    and py >= top - RIDGE_MARGIN
                ):
                    hide = True
                    break
            # Bachelor's gentle upper-left tangent. See BACHELOR_FLANK.
            if hide and _hill == "mt-bachelor" and bachelor_flank(px, py):
                hide = False
            # Screen-cell test, this hill only. A spur that is not the
            # skyline still owns the pixels it covers. The short-gap hold
            # still applies, so a one-sample miss on the near face returns.
            if (
                depth_grid is not None
                and not hide
                and (depth_hide is None or depth_hide(px, py))
            ):
                near = depth_grid.nearest(px, py)
                if near < 1e8 and yr - near >= depth_grid.tol:
                    hide = True
            # Whole-DEM z-buffer, this hill only. The run-window skyline
            # does not contain a foreground ridge, so a contour can draw
            # straight through that face. The short-gap hold still applies.
            if zbuf is not None and not hide and zbuf_tol:
                near = zbuf_at(zbuf, px, py)
                if near is not None and yr - near >= zbuf_tol:
                    hide = True
            if hide:
                hidden += 1
            chunk.append((px, py, yr, hide))
        flush()

    before, before_kept = contour_lines(chunks, contour_hold, contour_draw, contour_keep, _hill in CONTOUR_NO_CROSS)
    print("occlusion", "kept", before_kept, "hidden", hidden, "lines", len(before))

    def tight_hide(px, py, spec=tight):
        if not spec:
            return False

        def inside(region):
            xb = region.get("x")
            yb = region.get("y")
            if xb and not (xb[0] <= px <= xb[1]):
                return False
            if yb and not (yb[0] <= py <= yb[1]):
                return False
            return True

        regions = spec.get("regions")
        if regions:
            return any(inside(region) for region in regions)
        return inside(spec)

    if tight:
        apply_floating_horizon(
            chunks, col_of, tight["tol"], tight.get("min_run"), tight_hide,
            release_no_cross=bool(tight.get("release_no_cross")),
        )
    keep = HORIZON_KEEP.get(_hill)
    keep_lock = None
    if keep:
        apply_floating_horizon(chunks, col_of, keep[0], keep[1], None, release_no_cross=False)
        # Inclusive top edge matches HORIZON_REGION (py <= 1000/3).
        y_cut = 1000.0 / 3.0
        hold_now = contour_hold or MIN_RUN
        published = [
            solid_flags([p[3] for p in c], c, hold_now, contour_keep)
            for c in chunks
        ]
        drawn_xy = set()
        hidden_xy = set()
        for c, fl in zip(chunks, published):
            for (px, py, _yr, _h), flag in zip(c, fl):
                if py <= y_cut:
                    continue
                (hidden_xy if flag else drawn_xy).add((px, py))

        def keep_lock(ci, chunk, flags, drawn_xy=drawn_xy, hidden_xy=hidden_xy, y_cut=y_cut):
            forced = 0
            for i, (px, py, _yr, _h) in enumerate(chunk):
                if py <= y_cut:
                    continue
                key = (px, py)
                if key in drawn_xy:
                    if flags[i]:
                        forced += 1
                    flags[i] = False
                elif key in hidden_xy:
                    if not flags[i]:
                        forced += 1
                    flags[i] = True
            if forced:
                print("horizon_keep", "locked_lower", forced)
            return flags

    if float_tol is None and not tight and not keep:
        return before, len(before)
    _nocross_limit = None
    if _hill in HORIZON_NOCROSS_ONLY or _hill in HORIZON_NOCROSS_IN_REGION or _hill in HORIZON_CLIP_REGION:
        def _nocross_limit(px, py, key=_hill):
            return horizon_hides(key, px, py)
    if float_tol is not None:
        apply_floating_horizon(
            chunks, col_of, float_tol, float_min_run, float_hide,
            release_no_cross=_hill in HORIZON_RELEASE_NO_CROSS,
            release_limit=_nocross_limit,
        )
    if clear_join is not None:
        print("clearjoin", "max_gap", clear_join, "joined",
              join_clear_gaps(chunks, contour_hold or MIN_RUN, clear_join, contour_keep))
    if _hill in CONTOUR_NO_CROSS_BASE:
        print("segment_nocross", "split", _split_farther_crossings(chunks, limit_to=_nocross_limit))
    _cross_base = CONTOUR_NO_CROSS_BASE.get(_hill)
    drawn, kept = contour_lines(
        chunks, contour_hold, contour_draw, contour_keep,
        _hill in CONTOUR_NO_CROSS, _cross_base, _nocross_limit, keep_lock,
    )
    if _hill in HORIZON_RELEASE_NO_CROSS:
        hold = contour_hold or MIN_RUN
        final_flags = _join_blocked(chunks, hold, contour_keep, _cross_base, _nocross_limit)
        if keep_lock is not None:
            for _ci, _chunk in enumerate(chunks):
                final_flags[_ci] = keep_lock(_ci, _chunk, final_flags[_ci])
        segs, pairs = count_ridge_crossings(chunks, final_flags)
        print("ridgecross", _hill, "segments", segs, "pairs", pairs)
    if os.environ.get("RIDGE_CROSSING_REPORT") == "1":
        _hold = contour_hold or MIN_RUN
        if _hill in HORIZON_RELEASE_NO_CROSS:
            _rep_flags = final_flags
        elif _hill in CONTOUR_NO_CROSS:
            _rep_flags = _join_blocked(chunks, _hold, contour_keep, _cross_base, _nocross_limit)
            if keep_lock is not None:
                for _ci, _chunk in enumerate(chunks):
                    _rep_flags[_ci] = keep_lock(_ci, _chunk, _rep_flags[_ci])
        else:
            _rep_flags = [
                solid_flags([h for (_px, _py, _yr, h) in c], c, _hold, contour_keep)
                for c in chunks
            ]
            if keep_lock is not None:
                for _ci, _chunk in enumerate(chunks):
                    _rep_flags[_ci] = keep_lock(_ci, _chunk, _rep_flags[_ci])
        write_crossing_report(_hill, chunks, _rep_flags)
    before_bag = {}
    for _yr, line in before:
        for px, py in line:
            key = (px, py)
            before_bag[key] = before_bag.get(key, 0) + 1
    after_bag = {}
    for _yr, line in drawn:
        for px, py in line:
            key = (px, py)
            after_bag[key] = after_bag.get(key, 0) + 1
    # Lower third of the sheet. The jagged peaks sit here; the ski
    # runs sit above it.
    band = 1000.0 * 2.0 / 3.0
    hid_low = hid_high = 0
    for (px, py), n in before_bag.items():
        gone = n - after_bag.get((px, py), 0)
        if gone <= 0:
            continue
        if py >= band:
            hid_low += gone
        else:
            hid_high += gone
    print(
        "floathorizon",
        "tol", float_tol if float_tol is not None else tight["tol"],
        "before", before_kept,
        "after", kept,
        "hidden_low", hid_low,
        "hidden_high", hid_high,
        "band_y", round(band, 1),
        *(("min_run", float_min_run) if float_min_run else ()),
    )
    LAST_CONTOUR_CHUNKS[:] = [[(p[0], p[1], p[2], f) for p, f in zip(c, solid_flags([q[3] for q in c], c, contour_hold or MIN_RUN, contour_keep))] for c in chunks]
    return drawn, len(before)


def resolve_sun(facing_deg, settings):
    """One sun. Azimuth follows the hill unless a setting overrides it."""
    settings = settings or {}
    azimuth = settings.get("azimuth")
    if azimuth is None:
        azimuth = (facing_deg - SUN_OFFSET_CCW) % 360.0
    return {
        "azimuth": float(azimuth) % 360.0,
        "elevation": float(settings.get("elevation", SUN_ELEVATION)),
        "intensity": float(settings.get("intensity", SUN_INTENSITY)),
        "ambient": float(settings.get("ambient", SUN_AMBIENT)),
        "shade": settings.get("shade") or SHADE_MODE,
    }


def sun_vector(facing_rad, sun):
    """Unit vector toward the sun, in the view frame (right, away, up)."""
    az = math.radians(sun["azimuth"])
    el = math.radians(sun["elevation"])
    east = math.cos(el) * math.sin(az)
    north = math.cos(el) * math.cos(az)
    up = math.sin(el)
    ca, sa = math.cos(facing_rad), math.sin(facing_rad)
    xr = east * ca - north * sa
    yr = east * sa + north * ca
    length = math.hypot(xr, math.hypot(yr, up)) or 1.0
    return xr / length, yr / length, up / length


def shade_grey(ndotl, sun):
    """Lambertian reflectance. Never black.

    soft divides ambient back out and maps the light onto 156-250.
    contrast leaves ambient in the tone: 0.20 plus 0.80 of the square
    root of the light, mapped from 136 at no light to 252 in full sun.
    """
    n = max(0.0, min(1.0, ndotl))
    if sun.get("shade") == "contrast":
        lit = CONTRAST_AMBIENT + CONTRAST_INTENSITY * (n ** CONTRAST_GAMMA)
        return int(round(CONTRAST_GREY_LO + lit * (CONTRAST_GREY_HI - CONTRAST_GREY_LO)))
    lit = sun["ambient"] + sun["intensity"] * n
    peak = sun["ambient"] + sun["intensity"]
    t = (lit - sun["ambient"]) / max(peak - sun["ambient"], 1e-6)
    return int(round(SOFT_GREY_LO + t * (SOFT_GREY_HI - SOFT_GREY_LO)))


def hillshade_png(grid, paper, sun_dir, sun):
    """Projected terrain mesh. Far quads first, so the near slope wins."""
    rows = len(grid)
    cols = len(grid[0]) if rows else 0
    image = Image.new("RGBA", (1000, 1000), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    greys = []

    def neighbor(ci, ri, dc, dr):
        cc, rr = ci + dc, ri + dr
        if 0 <= cc < cols and 0 <= rr < rows:
            return grid[rr][cc]
        return None

    def normal_grey(ci, ri):
        cell = grid[ri][ci]
        if cell is None:
            return None
        left, right = neighbor(ci, ri, -1, 0), neighbor(ci, ri, 1, 0)
        down, up = neighbor(ci, ri, 0, -1), neighbor(ci, ri, 0, 1)
        if left and right:
            dx = right[3] - left[3]
            dzdx = (right[2] - left[2]) / dx if abs(dx) >= 1 else 0.0
        elif right:
            dx = right[3] - cell[3]
            dzdx = (right[2] - cell[2]) / dx if abs(dx) >= 1 else 0.0
        elif left:
            dx = cell[3] - left[3]
            dzdx = (cell[2] - left[2]) / dx if abs(dx) >= 1 else 0.0
        else:
            return None
        if down and up:
            dy = up[4] - down[4]
            dzdy = (up[2] - down[2]) / dy if abs(dy) >= 1 else 0.0
        elif up:
            dy = up[4] - cell[4]
            dzdy = (up[2] - cell[2]) / dy if abs(dy) >= 1 else 0.0
        elif down:
            dy = cell[4] - down[4]
            dzdy = (cell[2] - down[2]) / dy if abs(dy) >= 1 else 0.0
        else:
            return None
        # The drawing stretches height, so the shade uses the same slopes
        # with a modest z-factor. Otherwise a facing slope stays one grey.
        nx, ny, nz = -dzdx * 2.0, -dzdy * 2.0, 1.0
        length = math.hypot(nx, math.hypot(ny, nz)) or 1.0
        ndotl = (nx * sun_dir[0] + ny * sun_dir[1] + nz * sun_dir[2]) / length
        return shade_grey(ndotl, sun)

    # ri grows away from the camera, so the high rows are the far slope.
    for ri in range(rows - 2, -1, -1):
        for ci in range(cols - 1):
            quad = (
                grid[ri][ci],
                grid[ri][ci + 1],
                grid[ri + 1][ci + 1],
                grid[ri + 1][ci],
            )
            if any(cell is None for cell in quad):
                continue
            grey = normal_grey(ci, ri)
            if grey is None:
                continue
            greys.append(grey)
            pts = [paper(cell[0], cell[1]) for cell in quad]
            if max(p[0] for p in pts) < -20 or min(p[0] for p in pts) > 1020:
                continue
            if max(p[1] for p in pts) < -20 or min(p[1] for p in pts) > 1020:
                continue
            draw.polygon(pts, fill=(grey, grey, grey, 255))
    if not greys:
        return None, None, None
    # Blur against white so clear pixels do not pull the tone toward black.
    flat = Image.new("RGB", image.size, (255, 255, 255))
    flat.paste(image, mask=image.split()[-1])
    flat = flat.filter(ImageFilter.GaussianBlur(radius=1.8))
    alpha = image.split()[-1].filter(ImageFilter.GaussianBlur(radius=1.6))
    image = flat.convert("RGBA")
    image.putalpha(alpha)
    buf = io.BytesIO()
    image.save(buf, format="PNG", optimize=True)
    return base64.b64encode(buf.getvalue()).decode("ascii"), min(greys), max(greys)


def edge_fit(pts, margin, right=1000.0, bottom=880.0):
    """Centre the drawing, then zoom out until every side clears `margin`.

    The caption covers the bottom of the square, so the lower frame edge
    is `bottom` (880), not 1000. Returns (scale, cx, cy, tcx, tcy).
    Scale stays 1 and the centre is unchanged when the drawing is already
    clear of the margin. Scale is below 1 only as far as the margin needs.
    """
    minx = min(p[0] for p in pts)
    maxx = max(p[0] for p in pts)
    miny = min(p[1] for p in pts)
    maxy = max(p[1] for p in pts)
    cx = (minx + maxx) / 2.0
    cy = (miny + maxy) / 2.0
    if min(minx, right - maxx, miny, bottom - maxy) >= margin - 0.05:
        return 1.0, cx, cy, cx, cy
    tcx = right / 2.0
    tcy = bottom / 2.0
    half_w = max((maxx - minx) / 2.0, 1.0)
    half_h = max((maxy - miny) / 2.0, 1.0)
    avail_w = max((right - 2.0 * margin) / 2.0, 1.0)
    avail_h = max((bottom - 2.0 * margin) / 2.0, 1.0)
    scale = min(1.0, avail_w / half_w, avail_h / half_h)
    return scale, cx, cy, tcx, tcy


# Run-name labels. Tried largest first. Ink includes the white halo.
# A label is kept only when that ink clears every run and lift stroke
# and every name already placed. Contours stay out of the test: they
# are the ground, not trail geometry.
LABEL_FONT_SIZES = (6.0, 5.2, 4.5, 4.0, 3.5)
LABEL_TRACK = 0.02
LABEL_CAP = 0.72
LABEL_DESC = 0.25
# Pixels between the host stroke's edge and the label ink.
LABEL_CLEAR = 0.85
# Pixels between label ink and any other stroke edge, and between labels.
LABEL_GAP = 0.40
LABEL_LABEL_GAP = 0.65
LABEL_CELL = 48.0


def label_halo(size):
    return max(0.34, size * 0.08)


_LABEL_FONT = None


def label_measure_font():
    """Arial-bold metrics. font-weight 600 falls back to bold, and
    Liberation Sans matches Arial, which is wider than Helvetica."""
    global _LABEL_FONT
    if _LABEL_FONT is False:
        return None
    if _LABEL_FONT is not None:
        return _LABEL_FONT
    path = Path("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf")
    if not path.exists():
        _LABEL_FONT = False
        return None
    _LABEL_FONT = ImageFont.truetype(str(path), 100)
    return _LABEL_FONT


def label_width(name, size):
    n = len(name)
    if n <= 0:
        return 0.0
    tracking = (n - 1) * size * LABEL_TRACK
    font = label_measure_font()
    if font is None:
        return n * size * 0.72 + tracking
    # A few percent over the measured advance covers Helvetica Neue
    # versus Arial and the halo at the last letter.
    return font.getlength(name) * (size / 100.0) * 1.04 + tracking


def cumulative(pts):
    acc = [0.0]
    for a, b in zip(pts, pts[1:]):
        acc.append(acc[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    return acc


def point_along(pts, acc, dist):
    if dist <= 0.0:
        return pts[0]
    if dist >= acc[-1]:
        return pts[-1]
    i = bisect.bisect_right(acc, dist) - 1
    span = acc[i + 1] - acc[i]
    t = (dist - acc[i]) / span if span else 0.0
    ax, ay = pts[i]
    bx, by = pts[i + 1]
    return (ax + (bx - ax) * t, ay + (by - ay) * t)


def slice_along(pts, acc, s0, s1):
    out = [point_along(pts, acc, s0)]
    for i in range(1, len(acc) - 1):
        if s0 < acc[i] < s1:
            out.append(pts[i])
    end = point_along(pts, acc, s1)
    if math.hypot(end[0] - out[-1][0], end[1] - out[-1][1]) > 0.05:
        out.append(end)
    elif len(out) < 2:
        out.append(end)
    return out


def label_ribbon(pts, size, host_half, halo, side=1.0):
    """OBBs of the glyph ink, offset beside `pts`.

    side > 0 is the left normal of the path (uy, -ux): negative SVG dy,
    above a left-to-right baseline. side < 0 is the other side. The
    ribbon is the ink, halo included.
    """
    acc = cumulative(pts)
    length = acc[-1]
    if length < 0.5:
        return [], 0.0
    desc = size * LABEL_DESC
    cap = size * LABEL_CAP
    halo_out = halo / 2.0
    baseline = host_half + LABEL_CLEAR + desc + halo_out
    near = baseline - desc - halo_out
    far = baseline + cap + halo_out
    mid_off = (near + far) * 0.5
    half_h = (far - near) * 0.5
    step = max(2.8, size * 0.55)
    boxes = []
    s = 0.0
    while s < length - 0.05:
        e = min(length, s + step)
        if e - s < 0.35:
            break
        p0 = point_along(pts, acc, s)
        p1 = point_along(pts, acc, e)
        dx = p1[0] - p0[0]
        dy = p1[1] - p0[1]
        hyp = math.hypot(dx, dy)
        if hyp < 0.05:
            s = e
            continue
        ux, uy = dx / hyp, dy / hyp
        nx, ny = uy * side, -ux * side
        cx = (p0[0] + p1[0]) * 0.5 + nx * mid_off
        cy = (p0[1] + p1[1]) * 0.5 + ny * mid_off
        boxes.append((cx, cy, ux, uy, nx, ny, hyp * 0.5 + 0.12, half_h))
        if e >= length - 0.05:
            break
        s = e
    return boxes, baseline


def _cs_code(x, y, hw, hh):
    code = 0
    if x < -hw:
        code |= 1
    elif x > hw:
        code |= 2
    if y < -hh:
        code |= 4
    elif y > hh:
        code |= 8
    return code


def segment_hits_obb(ax, ay, bx, by, cx, cy, ux, uy, nx, ny, hw, hh):
    """True when segment AB meets the oriented box, edge included."""
    def loc(x, y):
        dx = x - cx
        dy = y - cy
        return dx * ux + dy * uy, dx * nx + dy * ny

    x0, y0 = loc(ax, ay)
    x1, y1 = loc(bx, by)
    c0 = _cs_code(x0, y0, hw, hh)
    c1 = _cs_code(x1, y1, hw, hh)
    for _ in range(12):
        if c0 == 0 or c1 == 0:
            return True
        if c0 & c1:
            return False
        code = c0 or c1
        dx = x1 - x0
        dy = y1 - y0
        if code & 1:
            if dx == 0.0:
                return False
            t = (-hw - x0) / dx
            x, y = -hw, y0 + t * dy
        elif code & 2:
            if dx == 0.0:
                return False
            t = (hw - x0) / dx
            x, y = hw, y0 + t * dy
        elif code & 4:
            if dy == 0.0:
                return False
            t = (-hh - y0) / dy
            x, y = x0 + t * dx, -hh
        else:
            if dy == 0.0:
                return False
            t = (hh - y0) / dy
            x, y = x0 + t * dx, hh
        if code == c0:
            x0, y0 = x, y
            c0 = _cs_code(x0, y0, hw, hh)
        else:
            x1, y1 = x, y
            c1 = _cs_code(x1, y1, hw, hh)
    return False


def _obb_corners(box, extra):
    cx, cy, ux, uy, nx, ny, hw, hh = box
    hw += extra
    hh += extra
    return [
        (cx + ux * sx + nx * sy, cy + uy * sx + ny * sy)
        for sx in (-hw, hw)
        for sy in (-hh, hh)
    ]


def obbs_overlap(a, b, gap):
    axes = ((a[2], a[3]), (a[4], a[5]), (b[2], b[3]), (b[4], b[5]))
    ca = _obb_corners(a, gap)
    cb = _obb_corners(b, 0.0)
    for ax, ay in axes:
        pa = [p[0] * ax + p[1] * ay for p in ca]
        pb = [p[0] * ax + p[1] * ay for p in cb]
        if max(pa) < min(pb) or max(pb) < min(pa):
            return False
    return True


# Optional back-bowl layer: runs (by centroid box) and lifts (by name) drawn
# with an extra "sh-bowl" class, hidden until the viewer's toggle adds
# "sh-bowl-on". The catalog marks the same runs ("b": 1) and "bowlLifts".
BACK_BOWL = {
    "stevens-pass": {
        "name": "Mill Valley",
        "lat_max": 47.735,
        "lon_min": -121.086,
        "lifts": ("Jupiter Express", "Southern Cross"),
    },
    # Arapahoe Basin's back side: Montezuma Bowl (south of the Lenawee
    # ridge, Zuma Lift) and the Beavers / Steep Gullies (west, Beavers lift).
    # Each box is lon_min, lon_max, lat_min, lat_max on the run centroid.
    "arapahoe-basin": {
        "name": "Back Side",
        "boxes": (
            (-106.0, -105.0, 39.0, 39.6235),
            (-106.0, -105.8815, 39.6235, 39.6350),
        ),
        "lifts": ("Zuma Lift", "Beavers"),
    },
}


def in_back_bowl(slug, feat, is_lift=False):
    cfg = BACK_BOWL.get(slug)
    if not cfg:
        return False
    if is_lift:
        return feat.get("name") in cfg["lifts"]
    pts = [p for ln in feat["lines"] for p in ln]
    if not pts:
        return False
    lon = sum(p[0] for p in pts) / len(pts)
    lat = sum(p[1] for p in pts) / len(pts)
    if "boxes" in cfg:
        return any(a <= lon <= b and c <= lat <= d for a, b, c, d in cfg["boxes"])
    return lat < cfg["lat_max"] and lon > cfg["lon_min"]



def _trees_group(text):
    """The <g class="sh-frontal-trees"> group in a sheet, or ""."""
    key = '<g class="sh-frontal-trees"'
    i = text.find(key)
    if i < 0:
        return ""
    depth = 0
    j = i
    n = len(text)
    while j < n:
        if text.startswith("</g>", j):
            depth -= 1
            j += 4
            if depth == 0:
                return text[i:j]
            continue
        if text.startswith("<g", j) and (j + 2 >= n or text[j + 2] in " \t>"):
            depth += 1
            j += 2
            continue
        j += 1
    return ""


def keep_published_trees(svg, dest):
    """Carry the bird's-eye trees over when a sheet is re-rendered.

    This script only draws contours, runs, lifts, and labels. The tree wash
    comes from build-tree-overlays.py, either as <stem>.wash.svg (the sheet
    then carries data-sh-wash="lazy", which is what tells the page to fetch
    it) or, on older sheets, inline. A plain re-render (ridge clip, line
    weights) used to drop both, so Trees showed nothing on Park City (#524)
    and Lake Louise front (#527). Set FRONTAL_DROP_TREES=1 to skip this.
    """
    if os.environ.get("FRONTAL_DROP_TREES") == "1":
        return svg
    dest = Path(dest)
    old = dest.read_text(errors="ignore") if dest.exists() else ""
    wash = dest.with_name(dest.stem + ".wash.svg")
    if 'data-sh-wash="' in svg or "sh-frontal-trees" in svg:
        return svg
    if wash.exists() or 'data-sh-wash="lazy"' in old[:400]:
        if not wash.exists():
            print("warning: sheet was lazy but", wash.name, "is missing", file=sys.stderr)
        print("trees: kept lazy wash flag for", wash.name)
        return svg.replace("<svg ", '<svg data-sh-wash="lazy" ', 1)
    group = _trees_group(old)
    if group:
        # Same spot build-tree-overlays.py and the page use: under the contours.
        at = svg.find("<g>\n", svg.find('<g class="sh-frontal-art">'))
        if at >= 0:
            print("trees: kept inline sh-frontal-trees group from", dest.name)
            return svg[:at] + group + "\n" + svg[at:]
        print("warning: no contour group to put the old trees under", file=sys.stderr)
    return svg

def build(arr, gt, runs, lifts, facing, lock_facing=False, out_path=None, slug="hill", elevation=73.0, z_scale=None, depth_scale=1.0, sun=None, run_width=2.2, full_ground=False, frame_scale=1.0, edge_margin=0.0, frame_runs=None, ridge_fade=None, lift_width=None, run_labels=False, post_scale=1.0, pan_y=0.0):
    CURRENT_SHEET[0] = slug
    h, w = len(arr), len(arr[0])
    midlat = gt[3] + (h * gt[5]) / 2
    cos = math.cos(midlat * math.pi / 180)
    minlon, maxlat = gt[0], gt[3]
    maxlon = minlon + w * gt[1]
    minlat = maxlat + h * gt[5]
    origin_lon = (minlon + maxlon) / 2
    origin_lat = (minlat + maxlat) / 2
    m_lon = 111320 * cos
    m_lat = 110540

    def metres(lon, lat):
        return (lon - origin_lon) * m_lon, (lat - origin_lat) * m_lat

    def unmetres(x, y):
        return origin_lon + x / m_lon, origin_lat + y / m_lat

    ang = facing
    ca, sa = math.cos(ang), math.sin(ang)

    def rot(x, y):
        return x * ca - y * sa, x * sa + y * ca

    def unrot(xr, yr):
        return xr * ca + yr * sa, -xr * sa + yr * ca

    def orient(ang_now):
        nonlocal ca, sa
        ca, sa = math.cos(ang_now), math.sin(ang_now)
        pts = []
        step_r = max(1, h // 40)
        step_c = max(1, w // 40)
        for row in range(0, h, step_r):
            for col in range(0, w, step_c):
                z = arr[row][col]
                if z != z:
                    continue
                lon = minlon + (col + 0.5) * gt[1]
                lat = maxlat + (row + 0.5) * gt[5]
                xr, yr = rot(*metres(lon, lat))
                pts.append((yr, z))
        zs = sorted(p[1] for p in pts)
        high = zs[int(len(zs) * 0.9)]
        low = zs[int(len(zs) * 0.1)]
        hy = sum(p[0] for p in pts if p[1] >= high)
        ly = sum(p[0] for p in pts if p[1] <= low)
        return hy >= ly

    # Hand-set facings stay as given. A default facing is flipped when the
    # summit would otherwise sit on the near side.
    if lock_facing:
        ca, sa = math.cos(ang), math.sin(ang)
    elif not orient(ang):
        ang += math.pi
        orient(ang)

    # Ground window from the runs, so the resort fills the square.
    # frame_runs keeps the sheet where it was when some runs are not drawn.
    window_runs = frame_runs if frame_runs is not None else runs
    run_xy = []
    for run in window_runs:
        for line in run["lines"]:
            for lon, lat in line:
                run_xy.append(rot(*metres(lon, lat)))
    rxs = [p[0] for p in run_xy]
    rys = [p[1] for p in run_xy]
    pad_x = (max(rxs) - min(rxs)) * 0.06
    pad_y = (max(rys) - min(rys)) * 0.08
    gx0, gx1 = min(rxs) - pad_x, max(rxs) + pad_x
    gy0, gy1 = min(rys) - pad_y, max(rys) + pad_y
    if full_ground:
        # The run window can leave the summit and the near slope outside
        # the mesh. Those parts then project off the sheet and get clipped.
        corners = [
            rot(*metres(lon, lat))
            for lon, lat in (
                (minlon, maxlat),
                (maxlon, maxlat),
                (minlon, minlat),
                (maxlon, minlat),
            )
        ]
        gx0 = min(p[0] for p in corners)
        gx1 = max(p[0] for p in corners)
        gy0 = min(p[1] for p in corners)
        gy1 = max(p[1] for p in corners)

    # elevation is degrees above the horizon. pitch tilts up from a flat plan.
    pitch_rad = math.radians(90.0 - elevation)
    scale = Z_SCALE if z_scale is None else z_scale
    depth = depth_scale

    def project_xy(xr, yr, z):
        # xr, yr and z are metres. z is the real elevation, not a 0–1 fraction.
        # depth stretches yr only, so gentle slopes (large ground run per
        # contour) open up and steep slopes stay packed.
        return xr, yr * depth * math.cos(pitch_rad) + z * scale * math.sin(pitch_rad)

    grid = []
    for ri in range(ROWS):
        yr = gy0 + (gy1 - gy0) * ri / (ROWS - 1)
        line = []
        for ci in range(COLS):
            xr = gx0 + (gx1 - gx0) * ci / (COLS - 1)
            lon, lat = unmetres(*unrot(xr, yr))
            z = sample(arr, gt, lon, lat)
            if z is None:
                line.append(None)
                continue
            sx, sy = project_xy(xr, yr, z)
            line.append((sx, sy, z, xr, yr))
        grid.append(line)

    cells = [cell for line in grid for cell in line if cell]
    if len(cells) < 20:
        raise SystemExit("dem empty")
    xs = [c[0] for c in cells]
    ys = [c[1] for c in cells]
    minx, maxx = min(xs), max(xs)
    miny, maxy = min(ys), max(ys)
    # Fit the whole projection to the sheet. Depth scale 2 makes that
    # projection nearly square, so the topo reaches the card edges
    # instead of sitting in a white gutter. The page caption is painted
    # over the bottom band. Uniform scale: x and y stay true.
    # DEM fit gutter inside the 1000-unit sheet (not the 8 mm / 10×10 print margin).
    margin = 4
    view = 1000 - 2 * margin
    data_w = max(maxx - minx, 1)
    data_h = max(maxy - miny, 1)
    fit = min(view / data_w, view / data_h)
    pad_x = (1000 - data_w * fit) / 2
    pad_y = (1000 - data_h * fit) / 2

    def paper(sx, sy):
        px = pad_x + (sx - minx) * fit
        py = pad_y + (maxy - sy) * fit
        return px, py

    # The caption covers the bottom 120px. Runs have to sit inside the
    # square above that band, with a small margin. Shift the whole sheet
    # when a translation is enough. Scale only when the run box is taller
    # or wider than that opening, and only while the scale stays close to 1.
    # Below 0.82 the drawing would shrink badly, so the sheet is left as-is.
    safe_l, safe_t, safe_r, safe_b = 18.0, 18.0, 982.0, 862.0

    def run_paper_points():
        pts = []
        for run in window_runs:
            for line in run["lines"]:
                for lon, lat in line:
                    z = sample(arr, gt, lon, lat)
                    if z is None:
                        continue
                    xr, yr = rot(*metres(lon, lat))
                    pts.append(paper(*project_xy(xr, yr, z + RUN_CLEAR)))
        return pts

    run_pts = run_paper_points()
    fit_label = "inside"
    # A full-ground sheet is already fitted to the DEM. Shifting it to
    # centre the runs would push the restored peak or foreground back off.
    if full_ground:
        fit_label = "full-ground"
    elif len(run_pts) >= 2:
        rx0 = min(p[0] for p in run_pts)
        rx1 = max(p[0] for p in run_pts)
        ry0 = min(p[1] for p in run_pts)
        ry1 = max(p[1] for p in run_pts)
        outside = rx0 < safe_l or rx1 > safe_r or ry0 < safe_t or ry1 > safe_b
        box_w = rx1 - rx0
        box_h = ry1 - ry0
        safe_w = safe_r - safe_l
        safe_h = safe_b - safe_t
        if not outside:
            fit_label = "inside"
        elif box_w <= safe_w and box_h <= safe_h:
            dx = safe_l - rx0 if rx0 < safe_l else (safe_r - rx1 if rx1 > safe_r else 0.0)
            dy = safe_t - ry0 if ry0 < safe_t else (safe_b - ry1 if ry1 > safe_b else 0.0)
            base_paper = paper

            def paper(sx, sy, _base=base_paper, _dx=dx, _dy=dy):
                px, py = _base(sx, sy)
                return px + _dx, py + _dy

            fit_label = "shift %.1f %.1f" % (dx, dy)
        else:
            scale_fit = min(safe_w / max(box_w, 1.0), safe_h / max(box_h, 1.0))
            if scale_fit < 0.82:
                fit_label = "clip %.3f" % scale_fit
            else:
                cx = (rx0 + rx1) / 2.0
                cy = (ry0 + ry1) / 2.0
                scx = (safe_l + safe_r) / 2.0
                scy = (safe_t + safe_b) / 2.0
                base_paper = paper

                def paper(sx, sy, _base=base_paper, _cx=cx, _cy=cy, _scx=scx, _scy=scy, _s=scale_fit):
                    px, py = _base(sx, sy)
                    return _scx + (px - _cx) * _s, _scy + (py - _cy) * _s

                fit_label = "scale %.3f" % scale_fit

    # The overflow fit only pushes a drawing back inside the box, so a low
    # hill ends sitting on the caption. Centre the runs between the top
    # margin and the caption band. Terrain and lifts move with the sheet.
    # The shift is clamped so the runs stay inside that box.
    centered = [] if full_ground else (run_paper_points() if len(run_pts) >= 2 else [])
    if len(centered) >= 2:
        y0 = min(p[1] for p in centered)
        y1 = max(p[1] for p in centered)
        want = (safe_t + safe_b) / 2.0 - (y0 + y1) / 2.0
        dy_min = safe_t - y0
        dy_max = safe_b - y1
        vdy = min(max(want, dy_min), dy_max) if dy_min <= dy_max else 0.0
        if abs(vdy) >= 0.5:
            base_paper = paper

            def paper(sx, sy, _base=base_paper, _dy=vdy):
                px, py = _base(sx, sy)
                return px, py + _dy

            fit_label += " vcenter %.1f" % vdy
        else:
            fit_label += " vcenter 0"

    if frame_scale != 1:
        base_paper = paper

        def paper(sx, sy, _base=base_paper, _s=frame_scale):
            px, py = _base(sx, sy)
            return 500.0 + (px - 500.0) * _s, 500.0 + (py - 500.0) * _s

        fit_label += " frame %.3f" % frame_scale

    # US sheets pass a margin. Zoom the whole drawing out, about its own
    # centre, until the runs and lifts clear that margin. Stroke widths
    # are applied later in user units, so the line weight does not change.
    # Canada leaves edge_margin at 0 and skips this.
    if edge_margin > 0:
        # Stray lift terminals can sit thousands of units off the hill.
        # They must not decide the frame. Keep lifts that sit on the runs.
        run_box = []
        lift_box = []
        for group, z_add, bucket in (
            (window_runs, RUN_CLEAR, run_box),
            (lifts, LIFT_CLEAR, lift_box),
        ):
            for item in group:
                for line in item["lines"]:
                    for lon, lat in line:
                        z = sample(arr, gt, lon, lat)
                        if z is None:
                            continue
                        xr, yr = rot(*metres(lon, lat))
                        bucket.append(paper(*project_xy(xr, yr, z + z_add)))
        drawn_pts = run_box
        if len(run_box) >= 2:
            rx0 = min(p[0] for p in run_box)
            rx1 = max(p[0] for p in run_box)
            ry0 = min(p[1] for p in run_box)
            ry1 = max(p[1] for p in run_box)
            pad = 80.0
            lift_box = [
                p for p in lift_box
                if rx0 - pad <= p[0] <= rx1 + pad and ry0 - pad <= p[1] <= ry1 + pad
            ]
            drawn_pts = run_box + lift_box
        if len(drawn_pts) >= 2:
            margin_s, mcx, mcy, tcx, tcy = edge_fit(drawn_pts, edge_margin)
            if margin_s < 0.999 or abs(tcx - mcx) > 0.5 or abs(tcy - mcy) > 0.5:
                base_paper = paper

                def paper(sx, sy, _base=base_paper, _s=margin_s, _cx=mcx, _cy=mcy, _tx=tcx, _ty=tcy):
                    px, py = _base(sx, sy)
                    return _tx + (px - _cx) * _s, _ty + (py - _cy) * _s

                fit_label += " margin %.3f" % margin_s

    # Zoom-out and pan applied after the US edge-margin fit, so the margin
    # fit cannot undo them. post_scale < 1 pulls the sheet back around the
    # frame centre (500, 440, the area above the caption); pan_y < 0 moves
    # the drawing up. Set per hill in CAMERAS.
    if post_scale != 1 or pan_y:
        base_paper = paper

        def paper(sx, sy, _base=base_paper, _s=post_scale, _dy=pan_y):
            px, py = _base(sx, sy)
            return 500.0 + (px - 500.0) * _s, 440.0 + (py - 440.0) * _s + _dy

        fit_label += " post %.3f pan %.1f" % (post_scale, pan_y)

    facing_deg = math.degrees(ang) % 360.0
    sun = resolve_sun(facing_deg, sun)
    sun_dir = sun_vector(ang, sun)
    shade_b64, shade_lo, shade_hi = None, None, None
    if sun.get("shade") in ("soft", "contrast"):
        shade_cols, shade_rows = 220, 150
        shade_grid = []
        for ri in range(shade_rows):
            yr = gy0 + (gy1 - gy0) * ri / (shade_rows - 1)
            line = []
            for ci in range(shade_cols):
                xr = gx0 + (gx1 - gx0) * ci / (shade_cols - 1)
                lon, lat = unmetres(*unrot(xr, yr))
                z = sample(arr, gt, lon, lat)
                if z is None:
                    line.append(None)
                    continue
                sx, sy = project_xy(xr, yr, z)
                line.append((sx, sy, z, xr, yr))
            shade_grid.append(line)
        shade_b64, shade_lo, shade_hi = hillshade_png(shade_grid, paper, sun_dir, sun)

    bins = 2000
    empty_py = [1e9] * bins
    empty_depth = [0.0] * bins

    def col_of(px):
        i = int(px / 1000 * (bins - 1))
        return max(0, min(bins - 1, i))

    # Every DEM sample in the resort window. Contours are interpolated
    # between these samples, so they cannot sit above this skyline.
    samples = []
    for r in range(h):
        lat = maxlat + (r + 0.5) * gt[5]
        for c in range(w):
            z = arr[r][c]
            if z != z:
                continue
            lon = minlon + (c + 0.5) * gt[1]
            xr, yr = rot(*metres(lon, lat))
            if xr < gx0 or xr > gx1 or yr < gy0 or yr > gy1:
                continue
            samples.append((yr, paper(*project_xy(xr, yr, z))))
    samples.sort()
    step = 6.0
    horizon_py = empty_py[:]
    horizon_depth = empty_depth[:]
    snap_yr = []
    snap_py = []
    snap_depth = []
    buckets = {}
    for yr, (px, py) in samples:
        buckets.setdefault(int(yr // step), []).append((px, py, yr))

    def paint(px, py, yr):
        i = col_of(px)
        if py < horizon_py[i]:
            horizon_py[i] = py
            horizon_depth[i] = yr

    for key in sorted(buckets):
        snap_yr.append(key * step)
        snap_py.append(horizon_py[:])
        snap_depth.append(horizon_depth[:])
        row = sorted(buckets[key])
        for (ax, ay, ayr), (bx, by, byr) in zip(row, row[1:]):
            paint(ax, ay, ayr)
            gap = bx - ax
            # Bridge one DEM cell. A wider gap is a real break in the ridge.
            if gap <= 0 or gap > 26:
                continue
            steps = max(1, int(gap))
            for k in range(1, steps):
                t = k / steps
                paint(ax + (bx - ax) * t, ay + (by - ay) * t, ayr + (byr - ayr) * t)
        if row:
            paint(*row[-1])

    def horizon_at(yr):
        # Skyline of samples strictly nearer than this depth. Comparison only.
        idx = bisect.bisect_right(snap_yr, yr) - 1
        if idx < 0:
            return empty_py, empty_depth
        return snap_py[idx], snap_depth[idx]

    depth_grid = None
    depth_hide = None
    spec = DEPTH_GRIDS.get(slug)
    if spec:
        depth_grid = DepthGrid(spec["cell"], spec["tol"], spec["reach"])
        for yr, (px, py) in samples:
            depth_grid.add(px, py, yr)
        band = spec.get("y")
        if band:
            depth_hide = lambda px, py, lohi=band: lohi[0] <= py <= lohi[1]
        print(
            "depthgrid",
            "cells", depth_grid.filled,
            "cell", depth_grid.cell,
            "reach", depth_grid.reach,
            "tol", depth_grid.tol,
        )

    run_depth = None
    run_depth_spec = RUN_DEPTH.get(horizon_key(slug))
    if run_depth_spec:
        run_depth = DepthGrid(
            run_depth_spec["cell"], run_depth_spec["tol"], run_depth_spec["reach"]
        )
        for yr, (px, py) in samples:
            run_depth.add(px, py, yr)

    _hkey = horizon_key(slug)
    _float_tol, _float_min_run = floating_horizon_for(slug)
    print(
        "horizon",
        "key", _hkey,
        "tol", _float_tol,
        "min_run", _float_min_run,
        "tuned", hand_tuned_horizon(_hkey),
    )
    zbuf_tol = ZBUF_TOL.get(horizon_key(slug))
    zbuf = None
    if zbuf_tol:
        zbuf = dem_zbuffer(arr, gt, paper, project_xy, metres, rot)
    contours, stroke_lines = project_contours(
        arr, gt, paper, project_xy, metres, rot, horizon_at, col_of, depth_grid,
        float_tol=_float_tol,
        float_min_run=_float_min_run,
        float_hide=(lambda px, py, key=_hkey: horizon_hides(key, px, py))
        if (_hkey in HORIZON_REGION or _hkey == "mt-bachelor") and _hkey not in HORIZON_NOCROSS_ONLY
        else None,
        contour_hold=CONTOUR_HOLD.get(_hkey),
        contour_draw=CONTOUR_DRAW.get(_hkey),
        contour_keep=CONTOUR_KEEP.get(_hkey),
        clear_join=CONTOUR_CLEAR_JOIN.get(_hkey),
        tight=CONTOUR_TIGHT.get(_hkey),
        depth_hide=depth_hide,
        zbuf=zbuf,
        zbuf_tol=zbuf_tol,
    )

    def covered(px, py, yr):
        crest, cdepth = horizon_at(yr)
        i = col_of(px)
        nbin = len(crest)
        for j in (i - 1, i, i + 1):
            if j < 0 or j >= nbin:
                continue
            top = crest[j]
            if top < 1e8 and yr - cdepth[j] >= DEPTH_BIAS and py >= top - RIDGE_MARGIN:
                return True
        if zbuf is not None and zbuf_tol:
            near = zbuf_at(zbuf, px, py)
            if near is not None and yr - near >= zbuf_tol:
                return True
        return False

    run_probe = None
    if RUN_CONTOUR_HORIZON.get(horizon_key(slug)) is not None:
        run_probe = ContourCrest(LAST_CONTOUR_CHUNKS, col_of)
    run_tol = RUN_CONTOUR_HORIZON.get(horizon_key(slug))

    def covered_run(px, py, yr):
        # Also behind when the drawn contours nearer than this point
        # already crest above it on screen. A low near ridge that the
        # 40 m skyline test misses still hides the run there.
        if covered(px, py, yr):
            return True
        return run_probe is not None and run_probe.hides(px, py, yr, run_tol)

    def stroke(lines, colour, width, z_add=0.0, dash=None, css_class=None, occlude=False, fade_opacity=None, chunks_out=None):
        parts = []
        # Dash lives on the element that asks for it. Everything else is
        # explicitly solid so a lift dash cannot inherit onto contours.
        dash_value = dash if dash else "none"
        klass = f' class="{css_class}"' if css_class else ""

        def emit(chunk, opacity=None):
            if len(chunk) < 2:
                return
            if chunks_out is not None:
                chunks_out.append([(p[0], p[1]) for p in chunk])
            pts = " ".join(f"{p[0]:.1f},{p[1]:.1f}" for p in chunk)
            op_attr = f' stroke-opacity="{opacity:.2f}"' if opacity is not None else ""
            op_style = f"stroke-opacity:{opacity:.2f};" if opacity is not None else ""
            parts.append(
                f'<polyline{klass} points="{pts}" fill="none" stroke="{colour}"{op_attr} '
                f'style="fill:none;stroke:{colour};{op_style}stroke-width:{width};'
                f"stroke-dasharray:{dash_value};"
                f'stroke-linejoin:round;stroke-linecap:round;vector-effect:none"/>'
            )

        for line in lines:
            sampled = []

            run_spec = RUN_HORIZON.get(horizon_key(slug)) if fade_opacity is not None else None

            def tighten_run(samples):
                """Hide a run that sits behind a nearer ridge in this hill's band."""
                if not run_spec:
                    return
                tol = run_spec["tol"]
                min_run = run_spec.get("min_run") or 12
                xb = run_spec.get("x")
                yb = run_spec.get("y")
                marked = []
                for i, (px, py, yr, hide) in enumerate(samples):
                    if hide:
                        continue
                    if xb and not (xb[0] <= px <= xb[1]):
                        continue
                    if yb and not (yb[0] <= py <= yb[1]):
                        continue
                    crest, _depth = horizon_at(yr)
                    best = 1e9
                    col = col_of(px)
                    nbin = len(crest)
                    for j in (col - 1, col, col + 1):
                        if 0 <= j < nbin and crest[j] < best:
                            best = crest[j]
                    if best < 1e8 and py > best + tol:
                        samples[i] = (px, py, yr, True)
                        marked.append(i)
                if min_run <= 1 or len(marked) < 2:
                    if min_run > 1 and len(marked) == 1:
                        px, py, yr, _hide = samples[marked[0]]
                        samples[marked[0]] = (px, py, yr, False)
                    return
                groups = []
                start = prev = marked[0]
                for idx in marked[1:]:
                    if idx == prev + 1:
                        prev = idx
                        continue
                    groups.append((start, prev))
                    start = prev = idx
                groups.append((start, prev))
                for a, b in groups:
                    if b - a + 1 >= min_run:
                        continue
                    for i in range(a, b + 1):
                        px, py, yr, _hide = samples[i]
                        samples[i] = (px, py, yr, False)

            def flush_sampled():
                nonlocal sampled
                if len(sampled) < 2:
                    sampled = []
                    return
                if not occlude:
                    emit([(p[0], p[1]) for p in sampled])
                    sampled = []
                    return
                # Runs only. Lifts stay on the column skyline. A hill with
                # no RUN_DEPTH entry skips this, so its strokes are unchanged.
                if run_depth is not None and fade_opacity is not None:
                    sampled = _refine_run_depth(sampled, run_depth)
                tighten_run(sampled)
                flags = solid_flags(
                    [p[3] for p in sampled],
                    [(p[0], p[1]) for p in sampled],
                )
                if fade_opacity is None:
                    part = []
                    for (px, py, _yr, _hide), hidden in zip(sampled, flags):
                        if hidden:
                            emit(part)
                            part = []
                        else:
                            part.append((px, py))
                    emit(part)
                    sampled = []
                    return
                # Keep the run continuous. The shared sample is the point
                # where the line crosses the ridge, drawn in both pieces.
                part = []
                part_hidden = None
                for (px, py, _yr, _hide), hidden in zip(sampled, flags):
                    if part and hidden != part_hidden:
                        part.append((px, py))
                        emit(part, fade_opacity if part_hidden else None)
                        part = [(px, py)]
                    else:
                        part.append((px, py))
                    part_hidden = hidden
                emit(part, fade_opacity if part_hidden else None)
                sampled = []

            for lon, lat in line:
                z = sample(arr, gt, lon, lat)
                if z is None:
                    flush_sampled()
                    continue
                xr, yr = rot(*metres(lon, lat))
                px, py = paper(*project_xy(xr, yr, z + z_add))
                hide = (covered_run if fade_opacity is not None else covered)(px, py, yr) if occlude else False
                sampled.append((px, py, yr, hide))
            flush_sampled()
        return parts

    colours = {
        "novice": "#1e8a38",
        "easy": "#1e8a38",
        "intermediate": "#1d58ad",
        "advanced": "#111",
        "expert": "#111",
        "freeride": "#111",
        "extreme": "#111",
    }
    run_stroke = run_width
    lift_stroke = LIFT_W if lift_width is None else lift_width
    # A spread-out sheet steps down from the site-wide defaults. A hill
    # that sets its own run or lift width keeps that width.
    # A camera that sets its own width keeps it. Equality with the default
    # is only a proxy for "not set", so an explicit 2.2 / 1.7 still thins.
    cam_set = CAMERAS.get(slug) or {}
    if stroke_lines >= CONTOUR_THIN_CUTOFF:
        if "run_width" not in cam_set and run_width == 2.2:
            run_stroke = RUN_W_THIN
        if "lift_width" not in cam_set and (lift_width is None or lift_width == LIFT_W):
            lift_stroke = LIFT_W_THIN
    print(
        "strokes",
        "contours", stroke_lines,
        "cutoff", CONTOUR_THIN_CUTOFF,
        "run", run_stroke,
        "lift", lift_stroke,
    )
    run_parts = []
    # Visible trail ink, copied while the strokes are emitted so a label
    # test uses the same pieces the drawing does. Names stay with the run
    # they were emitted from; unnamed glades still block labels.
    obstacle_runs = []
    named_runs = []
    drop_rings = {
        "Shadows",
        "Thick of It",
        "Closets",
        "Legend's Trees",
        "Maverick's Terrain Park",
    } if slug == "steamboat-ski-resort" else set()
    for run in runs:
        if (run.get("name") or "").strip() in drop_rings:
            continue
        colour = colours.get(run.get("difficulty") or "", "#8a8a8a")
        pieces = [] if run_labels else None
        run_parts.extend(
            stroke(
                run["lines"],
                colour,
                run_stroke,
                z_add=RUN_CLEAR,
                css_class="sh-frontal-run" + (" sh-bowl" if in_back_bowl(slug, run) else ""),
                occlude=True,
                fade_opacity=ridge_fade,
                chunks_out=pieces,
            )
        )
        if pieces:
            obstacle_runs.extend(pieces)
            raw_name = run.get("name")
            if isinstance(raw_name, str) and raw_name.strip():
                named_runs.append((raw_name.strip(), pieces))
    lift_parts = []
    lift_pieces = []
    plan_slug = slug
    for suffix in ("-front", "-back"):
        if plan_slug.endswith(suffix):
            plan_slug = plan_slug[: -len(suffix)]
            break
    draw_lifts, lift_note = lifts_from_plan(plan_slug, runs, lifts)
    print("lifts_source", plan_slug, lift_note, flush=True)
    for lift in draw_lifts:
        lift_parts.extend(
            stroke(
                lift["lines"],
                "#111",
                lift_stroke,
                z_add=LIFT_CLEAR,
                dash="4 3",
                css_class="sh-frontal-lift" + (" sh-bowl" if in_back_bowl(slug, lift, True) else ""),
                occlude=True,
                chunks_out=lift_pieces if run_labels else None,
            )
        )

    label_xml = ""
    if run_labels:
        # One name per run, on a visible piece long enough to hold it,
        # reading left to right. The largest size that clears the trail
        # ink wins. A later name yields when it would touch a line or a
        # name already placed.
        segments = []
        for pts in obstacle_runs:
            half = run_stroke / 2.0 + LABEL_GAP
            for a, b in zip(pts, pts[1:]):
                if a[0] == b[0] and a[1] == b[1]:
                    continue
                segments.append((a[0], a[1], b[0], b[1], half))
        for pts in lift_pieces:
            half = lift_stroke / 2.0 + LABEL_GAP
            for a, b in zip(pts, pts[1:]):
                if a[0] == b[0] and a[1] == b[1]:
                    continue
                segments.append((a[0], a[1], b[0], b[1], half))
        grid = {}
        for index, seg in enumerate(segments):
            pad = seg[4]
            minx = min(seg[0], seg[2]) - pad
            maxx = max(seg[0], seg[2]) + pad
            miny = min(seg[1], seg[3]) - pad
            maxy = max(seg[1], seg[3]) + pad
            ix0 = int(math.floor(minx / LABEL_CELL))
            ix1 = int(math.floor(maxx / LABEL_CELL))
            iy0 = int(math.floor(miny / LABEL_CELL))
            iy1 = int(math.floor(maxy / LABEL_CELL))
            for ix in range(ix0, ix1 + 1):
                for iy in range(iy0, iy1 + 1):
                    grid.setdefault((ix, iy), []).append(index)
        stamp = [0] * len(segments)
        token = 1

        def hits_geometry(boxes):
            nonlocal token
            for box in boxes:
                cx, cy, ux, uy, nx, ny, hw, hh = box
                xs = []
                ys = []
                for sx in (-hw, hw):
                    for sy in (-hh, hh):
                        xs.append(cx + ux * sx + nx * sy)
                        ys.append(cy + uy * sx + ny * sy)
                ix0 = int(math.floor(min(xs) / LABEL_CELL))
                ix1 = int(math.floor(max(xs) / LABEL_CELL))
                iy0 = int(math.floor(min(ys) / LABEL_CELL))
                iy1 = int(math.floor(max(ys) / LABEL_CELL))
                token += 1
                if token == 2_000_000_000:
                    stamp[:] = [0] * len(segments)
                    token = 1
                for ix in range(ix0, ix1 + 1):
                    for iy in range(iy0, iy1 + 1):
                        for index in grid.get((ix, iy), ()):
                            if stamp[index] == token:
                                continue
                            stamp[index] = token
                            seg = segments[index]
                            pad = seg[4]
                            if segment_hits_obb(
                                seg[0], seg[1], seg[2], seg[3],
                                cx, cy, ux, uy, nx, ny,
                                hw + pad, hh + pad,
                            ):
                                return True
            return False

        def hits_labels(boxes, placed):
            for box in boxes:
                for other in placed:
                    if obbs_overlap(box, other, LABEL_LABEL_GAP):
                        return True
            return False

        by_name = {}
        for name, pieces in named_runs:
            bucket = by_name.setdefault(name, [])
            for pts in pieces:
                if len(pts) < 2:
                    continue
                ordered_pts = list(reversed(pts)) if pts[-1][0] < pts[0][0] else pts
                acc = cumulative(ordered_pts)
                if acc[-1] >= 4.0:
                    bucket.append((acc[-1], ordered_pts, acc))
        prepared = []
        for name, chunks in by_name.items():
            if not chunks:
                continue
            chunks.sort(key=lambda item: -item[0])
            prepared.append((chunks[0][0], name, chunks))
        prepared.sort(key=lambda item: -item[0])
        host_half = run_stroke / 2.0
        placed = []
        bits = []
        size_counts = {}

        def stations(length, span):
            if length < span + 1.2:
                return []
            mid = length * 0.5
            half = span * 0.5
            lo = half
            hi = length - half
            found = [mid]
            step = max(6.0, span * 0.4)
            k = 1
            while len(found) < 14:
                hit = False
                for dist in (mid - k * step, mid + k * step):
                    if lo <= dist <= hi:
                        found.append(dist)
                        hit = True
                if not hit:
                    break
                k += 1
            return found

        for name, _longest, chunks in ((item[1], item[0], item[2]) for item in prepared):
            chosen = None
            chosen_boxes = None
            chosen_size = None
            chosen_dy = None
            for size in LABEL_FONT_SIZES:
                width = label_width(name, size)
                halo = label_halo(size)
                found = False
                # Above the left-to-right line first. The other side is
                # used only when that size does not clear above.
                for side in (1.0, -1.0):
                    for length, pts, acc in chunks:
                        for dist in stations(length, width):
                            window = slice_along(pts, acc, dist - width * 0.5, dist + width * 0.5)
                            rounded = [(round(p[0], 1), round(p[1], 1)) for p in window]
                            clean = [rounded[0]]
                            for pt in rounded[1:]:
                                if pt != clean[-1]:
                                    clean.append(pt)
                            if len(clean) < 2:
                                continue
                            mid = clean[len(clean) // 2]
                            if mid[0] < 2.0 or mid[0] > 998.0 or mid[1] < 2.0 or mid[1] > 998.0:
                                continue
                            boxes, baseline = label_ribbon(clean, size, host_half, halo, side)
                            if not boxes:
                                continue
                            if hits_geometry(boxes) or hits_labels(boxes, placed):
                                continue
                            chosen = clean
                            chosen_boxes = boxes
                            chosen_size = size
                            chosen_dy = -baseline * side
                            found = True
                            break
                        if found:
                            break
                    if found:
                        break
                if found:
                    break
            if not chosen:
                continue
            placed.extend(chosen_boxes)
            size_counts[chosen_size] = size_counts.get(chosen_size, 0) + 1
            safe = name.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            path_id = "sh-run-label-%s-%d" % (slug, len(bits))
            path_d = "M " + " L ".join("%.1f,%.1f" % (px, py) for px, py in chosen)
            halo = label_halo(chosen_size)
            bits.append(
                f'<path id="{path_id}" d="{path_d}" fill="none" stroke="none"/>\n'
                f'<text font-size="{chosen_size:.1f}" dy="{chosen_dy:.2f}" stroke-width="{halo:.2f}">'
                f'<textPath href="#{path_id}" startOffset="50%" text-anchor="middle">{safe}</textPath></text>'
            )
        if bits:
            label_xml = (
                '<g class="sh-frontal-run-labels" fill="#111" fill-opacity="0.92" '
                'font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-weight="600" '
                'stroke="#ffffff" stroke-linejoin="round" stroke-linecap="round" '
                'paint-order="stroke fill" letter-spacing="0.02em">\n'
                + "\n".join(bits)
                + "\n</g>\n"
            )
        print(
            "run_labels", len(bits),
            "sizes", dict(sorted(size_counts.items(), reverse=True)),
            "obstacles", len(segments),
        )

    if not contours:
        raise SystemExit("no contours")
    front = min(item[0] for item in contours)
    back = max(item[0] for item in contours)
    span_d = max(back - front, 1)
    contour_xml = []
    contour_pts_in = 0
    contour_pts_out = 0
    for yr, line in sorted(contours, key=lambda item: -item[0]):
        # Farther up the hill is paler. The near face is a little darker.
        t = (yr - front) / span_d
        opacity = 0.50 - t * 0.26
        contour_pts_in += len(line)
        # Clip to the frame, then Douglas-Peucker. Each piece keeps this
        # contour's opacity. Runs and lifts are drawn further down, unclipped.
        for piece in clip_and_simplify_line(line):
            d = compact_points(piece, close=False)
            if not d:
                continue
            contour_pts_out += len(piece)
            # Join, cap, and dash come from .sh-frontal-contour. Opacity and
            # width stay on the element because each line fades on its own.
            contour_xml.append(
                f'<path class="sh-frontal-contour" d="{d}" transform="scale(.1)" '
                f'fill="none" stroke="#1a1a1a" stroke-opacity="{opacity:.3f}" '
                f'stroke-width="{CONTOUR_W}"/>'
            )
    print("contour_simplify", "points_in", contour_pts_in, "points_out", contour_pts_out, "strokes", len(contour_xml))
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">\n'
        '<g class="sh-frontal-art">\n'
        "<g>\n"
        + (
            f'<image class="sh-frontal-shade" x="0" y="0" width="1000" height="1000" '
            f'href="data:image/png;base64,{shade_b64}"/>\n'
            if shade_b64
            else ""
        )
        + "\n".join(contour_xml)
        + "\n</g>\n"
        + "\n".join(run_parts)
        + "\n"
        + "\n".join(lift_parts)
        + "\n"
        + label_xml
        + "</g>\n</svg>\n"
    )
    dest = Path(out_path) if out_path else (ROOT / "frontal" / f"{slug}.svg")
    dest.parent.mkdir(parents=True, exist_ok=True)
    svg = keep_published_trees(svg, dest)
    dest.write_text(svg)
    az = round(math.degrees(ang) % 360, 1)
    print(
        "wrote",
        dest,
        "bytes",
        dest.stat().st_size,
        "facing_deg",
        az,
        "sun_azimuth",
        round(sun["azimuth"], 1),
        "sun_elevation",
        round(sun["elevation"], 1),
        "sun_intensity",
        round(sun["intensity"], 2),
        "sun_ambient",
        round(sun["ambient"], 2),
        "shade",
        sun.get("shade"),
        "shade_grey",
        shade_lo,
        shade_hi,
        "elevation_deg",
        elevation,
        "pitch_deg",
        round(math.degrees(pitch_rad), 1),
        "z_scale",
        scale,
        "depth_scale",
        depth,
        "aspect",
        round((maxy - miny) / max(maxx - minx, 1), 2),
        "lift_20m",
        round(20 * scale * math.sin(pitch_rad), 2),
        "depth_20m",
        round(20 * depth * math.cos(pitch_rad), 2),
        "contour_w",
        CONTOUR_W,
        "fit",
        fit_label,
        "contours",
        len(contours),
        "runs",
        len(run_parts),
        "lifts",
        len(lift_parts),
        "z",
        round(min(c[2] for c in cells)),
        round(max(c[2] for c in cells)),
    )
    return az


def render_default(slug, edge_margin=0.0, frame_runs=None):
    """Cypress elevation and depth. A hand-set facing is locked; otherwise auto.

    frame_runs is the run set the sheet was fitted to. Pass it when `runs`
    in the geom file is a subset, so the crop, facing, and frame stay put.
    """
    global GEOM, DEM
    GEOM = _input(f"{slug}-geom.json")
    DEM = _input(f"{slug}-dem-wide.tif")
    cam = CAMERAS.get(slug) or {}
    runs, lifts = load_geom()
    sheet = frame_runs if frame_runs is not None else runs
    box = wide_box(sheet, lifts)
    print(slug, "bbox", tuple(round(v, 4) for v in box))
    ensure_dem(box)
    arr, gt = read_grid()
    print(slug, "dem", len(arr[0]), len(arr))
    if "facing" in cam:
        guess = math.radians(cam["facing"])
        lock = True
        print(slug, "hand_facing_deg", cam["facing"])
    else:
        guess = default_facing(arr, gt, sheet)
        lock = False
        print(slug, "default_facing_deg", round(math.degrees(guess) % 360, 1))
    build(
        arr,
        gt,
        runs,
        lifts,
        guess,
        lock_facing=lock,
        out_path=ROOT / "frontal" / f"{slug}.svg",
        slug=slug,
        elevation=cam.get("elevation", 15.0),
        depth_scale=cam.get("depth_scale", DEPTH_SCALE),
        sun=cam.get("sun"),
        run_width=cam.get("run_width", 2.2),
        full_ground=cam.get("full_ground", False),
        frame_scale=cam.get("frame_scale", 1.0),
        edge_margin=edge_margin,
        post_scale=cam.get("post_scale", 1.0),
        pan_y=cam.get("pan_y", 0.0),
        frame_runs=frame_runs,
        ridge_fade=cam.get("ridge_fade", RIDGE_FADE),
        lift_width=cam.get("lift_width", LIFT_W),
        run_labels=bool(cam.get("run_labels")),
    )


def render_cypress(frame_runs=None):
    """Hand-set Cypress facing. Same sheet as before, plus the default sun."""
    global GEOM, DEM
    slug = "cypress-mountain"
    GEOM = _input("cypress-mountain-geom.json")
    DEM = _input("cypress-dem-wide.tif")
    cam = CAMERAS[slug]
    runs, lifts = load_geom()
    sheet = frame_runs if frame_runs is not None else runs
    box = wide_box(sheet, lifts)
    print(slug, "bbox", tuple(round(v, 4) for v in box))
    ensure_dem(box)
    arr, gt = read_grid()
    build(
        arr,
        gt,
        runs,
        lifts,
        math.radians(cam["facing"]),
        lock_facing=True,
        out_path=ROOT / "frontal" / f"{slug}.svg",
        slug=slug,
        elevation=cam["elevation"],
        depth_scale=cam["depth_scale"],
        sun=cam.get("sun"),
        run_width=cam.get("run_width", 2.2),
        frame_scale=cam.get("frame_scale", 1.0),
        frame_runs=frame_runs,
        ridge_fade=cam.get("ridge_fade", RIDGE_FADE),
        lift_width=cam.get("lift_width", LIFT_W),
    )


def render_views(slug, edge_margin=0.0, frame_runs=None):
    """Write one locked frontal SVG per hand-set view, named {slug}-{view}.svg."""
    global GEOM, DEM
    GEOM = _input(f"{slug}-geom.json")
    DEM = _input(f"{slug}-dem-wide.tif")
    cam = CAMERAS.get(slug) or {}
    views = cam.get("views") or {}
    if not views:
        raise SystemExit(slug + " has no views")
    runs, lifts = load_geom()
    sheet = frame_runs if frame_runs is not None else runs
    box = wide_box(sheet, lifts)
    print(slug, "bbox", tuple(round(v, 4) for v in box))
    ensure_dem(box)
    arr, gt = read_grid()
    print(slug, "dem", len(arr[0]), len(arr))
    for name, facing in views.items():
        print(slug, name, "hand_facing_deg", facing)
        build(
            arr,
            gt,
            runs,
            lifts,
            math.radians(facing),
            lock_facing=True,
            out_path=ROOT / "frontal" / f"{slug}-{name}.svg",
            slug=f"{slug}-{name}",
            elevation=cam.get("elevation", 15.0),
            depth_scale=cam.get("depth_scale", DEPTH_SCALE),
            sun=cam.get("sun"),
            run_width=cam.get("run_width", 2.2),
            full_ground=cam.get("full_ground", False),
            frame_scale=cam.get("frame_scale", 1.0),
            edge_margin=edge_margin,
            frame_runs=frame_runs,
            ridge_fade=cam.get("ridge_fade", RIDGE_FADE),
            lift_width=cam.get("lift_width", LIFT_W),
        )


def main():
    # Grass stays at elevation 73 and is not re-rendered.
    for slug, draw in (
        ("cypress-mountain", render_cypress),
        ("grouse-mountain", lambda: render_default("grouse-mountain")),
        ("mt-seymour", lambda: render_default("mt-seymour")),
    ):
        try:
            draw()
        except Exception as err:
            print("fail", slug, err)
            dem = _input("cypress-dem-wide.tif" if slug == "cypress-mountain" else f"{slug}-dem-wide.tif")
            if dem.exists():
                dem.unlink()
            try:
                draw()
            except Exception as err2:
                print("skip", slug, err2)


if __name__ == "__main__":
    argv = sys.argv[1:]
    edge_margin = 0.0
    if argv and argv[0] == "--edge-margin":
        edge_margin = float(argv[1])
        argv = argv[2:]
    if argv:
        for slug in argv:
            cam = CAMERAS.get(slug) or {}
            if cam.get("views"):
                render_views(slug, edge_margin=edge_margin)
            elif slug == "cypress-mountain":
                render_cypress()
            else:
                render_default(slug, edge_margin=edge_margin)
    else:
        main()
