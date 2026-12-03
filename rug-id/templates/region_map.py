"""Shared region and map templates.

Every rug calls these two functions. While the field is null the guide's
empty slot is shown. A filled map uses the site's dark 148px frame. No pin
or zoom is invented here; both come from that rug's map object.
"""

import math

from templates.empty_slot import empty_slot, esc, runs, esc_attr

TILE = (
    "https://server.arcgisonline.com/ArcGIS/rest/services/"
    "Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
)


def render_region(value):
    if value is None or value == "":
        return empty_slot("Region", "Not in the source.")
    if isinstance(value, (str, list)):
        return runs(value)
    text = value.get("text") if isinstance(value, dict) else ""
    if not text:
        return empty_slot("Region", (value or {}).get("why") or "Not in the source.")
    return runs(text)


def _tile_xy(lat, lng, zoom):
    count = 2 ** zoom
    x = ((lng + 180) / 360) * count
    rad = math.radians(lat)
    y = (1 - math.log(math.tan(rad) + 1 / math.cos(rad)) / math.pi) / 2 * count
    return x, y


def render_map(value):
    if not isinstance(value, dict) or value.get("lat") is None or value.get("lng") is None:
        why = "Not in the source."
        if isinstance(value, dict) and value.get("why"):
            why = value["why"]
        return empty_slot("Map", why)
    zoom = int(value["zoom"])
    lat = float(value["lat"])
    lng = float(value["lng"])
    point_x, point_y = _tile_xy(lat, lng, zoom)
    tile_x = math.floor(point_x)
    tile_y = math.floor(point_y)
    origin_x = (tile_x - 1) * 256
    origin_y = (tile_y - 1) * 256
    shift_x = 74 - (point_x * 256 - origin_x)
    shift_y = 74 - (point_y * 256 - origin_y)
    tiles = []
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            src = TILE.format(z=zoom, y=tile_y + dy, x=tile_x + dx)
            left = (dx + 1) * 256
            top = (dy + 1) * 256
            tiles.append(
                f'<img alt="" draggable="false" src="{esc_attr(src)}" '
                f'style="left:{left}px;top:{top}px">'
            )
    label = esc(value.get("label") or "")
    label_html = f'<div class="vsf-lb-map-label">{label}</div>' if label else ""
    # The dot marks a cited centre. Omit it when the data has no pin flag.
    dot = '<span class="vsf-lb-dot" aria-hidden="true"></span>' if value.get("pin") else ""
    aria = esc_attr(label or "Map")
    return (
        f'<div class="rk-map vsf-lb-map" role="region" aria-label="{aria}">'
        f'<div class="vsf-lb-tiles" style="transform:translate({shift_x:.2f}px,{shift_y:.2f}px)">'
        + "".join(tiles)
        + "</div>"
        + dot
        + label_html
        + "</div>"
        + (
            f'<p class="rk-cap">Town location: <a href="{esc_attr(value["coordSource"])}">'
            f'{esc(value.get("coordTitle") or "coordinates")}</a>.</p>'
            if value.get("coordSource")
            else ""
        )
    )
