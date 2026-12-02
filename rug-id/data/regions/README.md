# Region timeline

`js/region-timeline.js` and `css/region-timeline.css` draw one fixed map for any region that has a data file. The Baluch file is the first.

## Mount

On the page that should show the map:

```html
<link rel="stylesheet" href="../css/region-timeline.css?v=20261202c">
<div class="region-timeline" data-region="baluch"></div>
<script src="../js/region-timeline.js?v=20261202c"></script>
```

The script loads `data/regions/{region}.json` next to the page. `data-region` may contain only lowercase letters, numbers, and hyphens. Set `data-src` on the element to load a different URL. Bump the `?v=` query on the stylesheet and the script together. The script sends that same query when it fetches the JSON.

## Data file

```json
{
  "id": "baluch",
  "title": "Baluch region",
  "places": [{ "name": "Iran", "coordinates": [61.047, 27.427] }],
  "periods": [
    {
      "label": "Present-day region",
      "years": "Today",
      "note": "One short note, shown under the map.",
      "sources": [{ "title": "Source name", "url": "https://example.com/" }],
      "places": [{ "name": "Karachi", "coordinates": [66.988, 24.872] }],
      "geometry": { "type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 0]]] }
    }
  ]
}
```

- `places` on the file are drawn for every period. `places` on a period are drawn only then. `coordinates` are `[longitude, latitude]`.
- `periods` run in slider order, earliest first. Each one needs `label`, `years`, `geometry`, `note`, and `sources`.
- `geometry` is a GeoJSON Polygon or MultiPolygon in WGS84 longitude and latitude. Simplify it before committing. A MultiPolygon is several separate parts.
- `sources` is a list of `{title, url}`. The map prints `Approximate extents. Sources:` and these titles.
- A period with no cited extent does not belong in the file. Do not draw a shape that a source does not support. Say in `note` when the outline is approximate, and what was left out.

## Adding a region

1. Add `data/regions/{slug}.json` in the format above.
2. Put `<div class="region-timeline" data-region="{slug}"></div>` where the map should sit.
3. Keep the stylesheet and script tags on that page.

## Baluch

`baluch.json` uses Natural Earth 1:10m admin-1, version 5.1.2, simplified at 0.04 degrees (Shapely, topology kept), then unioned.

- **Khanate of Kalat, 1749–1795.** Pakistan admin-1 `Baluchistan` union Iran admin-1 `Sistan and Baluchestan`. Those provinces contain the places Elfenbein names for Nasir Khan I. Karachi is a Natural Earth 1:50m populated-place point, not a filled district.
- **Present-day region.** That union plus Afghanistan admin-1 `Nimroz`. Spooner names southern Nimruz and southern Helmand. Helmand is not in the file, because the source gives no line inside the province.

Country labels sit on the Natural Earth label point of the province in that country (Sistan and Baluchestan, Baluchistan, Nimroz).
