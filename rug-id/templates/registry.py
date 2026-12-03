"""Field registry. A new field is a key, a renderer, and a line in ENTRY_FIELDS."""

from templates.marks import render as render_marks
from templates.region_map import render_map, render_region
from templates.weave import render as render_weave

# Labels live here so renaming one, for example Pile, does not touch the rugs.
CHECK_FIELDS = (
    ("knot", "Knot"),
    ("pile", "Pile"),
    ("structure", "Structure"),
    ("motifs", "Motifs"),
    ("colours", "Colours"),
    ("edges", "Edges"),
)

# Shared across every entry, including a whole-entry gap such as Yomut.
SHARED_FIELDS = (
    ("region", "Region", render_region),
    ("map", "Map", render_map),
    ("identifyingMarks", "Identifying marks", render_marks),
    ("weaveIllustration", "Weave illustration", render_weave),
)

ENTRY_FIELDS = tuple(key for key, _label in CHECK_FIELDS) + tuple(
    key for key, _label, _render in SHARED_FIELDS
)
