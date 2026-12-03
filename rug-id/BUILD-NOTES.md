# Rug ID data file and templates

Implementation outline, estimate, and what this build changed. Canadian spelling.

## Outline

One content file set, one renderer per field, and a local Python 3 script that writes `rug-id/index.html`. The published page stays plain HTML. Nothing is rendered in the browser, and there is no GitHub Actions step.

### Files

| Path | Role |
| --- | --- |
| `rug-id/data/page.json` | Intro, site nav, jump nav, Checks, pile/knot/weave, group headings and notes, sources |
| `rug-id/data/rugs.json` | The 59 entries, in page order |
| `rug-id/data/schematics/*.svg` | Drawings pulled out of the HTML. JSON points at the file |
| `rug-id/partials/baluch-sheet.html` | The one-off Baluch sheet, inserted after the Baluch entry |
| `rug-id/templates/registry.py` | Field key, label, and renderer. Renaming a label is one line here |
| `rug-id/templates/empty_slot.py` | The shared empty-slot markup |
| `rug-id/templates/checks.py` | The six checks |
| `rug-id/templates/colours.py` | Colour chips |
| `rug-id/templates/schematic.py` | Motif schematic |
| `rug-id/templates/region_map.py` | Shared region and map |
| `rug-id/templates/marks.py` | Shared identifying marks |
| `rug-id/templates/weave.py` | Shared weave illustration |
| `rug-id/templates/entry.py` | One entry. Every rug calls the shared field renderers |
| `rug-id/templates/page.py` | Page shell, groups, and the index built from the rug list |
| `rug-id/build.py` | `python3 rug-id/build.py` writes `rug-id/index.html` |
| `rug-id/extract.py` | One-time read of the previous hand-built page. Do not re-run it on the generated file |
| `rug-id/sanitize.py` | Drops dealer-attributed sentences during that extract |
| `css/rug-id.css` | The shared-field strip, and a visible map frame for when a map is filled in |

`css/rug-id.css` cache key is `?v=20261203a`. The scripts were not changed.

### Data schema

A rug:

```json
{
  "id": "ersari",
  "name": "Ersari",
  "group": "turkmen",
  "regionSlug": "amu-darya",
  "origin": "…",
  "schematic": { "src": "data/schematics/ersari.svg", "caption": "…" },
  "checks": {
    "knot": { "text": "Asymmetric knot." },
    "pile": null,
    "colours": {
      "chips": [{ "swatch": "madder", "label": "Madder red" }],
      "text": "…",
      "placeholders": [{ "label": "Herati drawing", "why": "…" }]
    }
  },
  "notable": "…",
  "redFlags": "…",
  "region": null,
  "map": null,
  "identifyingMarks": null,
  "weaveIllustration": null
}
```

`null` on a check is the labelled empty slot, why “Not in the source.” A check that already had a different why is `{ "empty": true, "why": "…" }`. Chips, prose and in-field gaps stay on the check. When a sentence has a link, `text` is a list of strings and `{ "href", "text" }` objects.

`regionSlug` is the existing group-tag filter (`data-region`). It is not the new region field. Region, map, identifying marks and weave illustration are null on every rug, including Yomut. The entry template calls one renderer for each, so the markup is not copied per rug.

Yomut is `{ "emptyEntry": true, "why": "The guide has no Yomut section yet." }` plus those four shared slots.

A filled map, later, is `{ "lat", "lng", "zoom", "label" }` and, only when a centre is cited, `"pin": true`. This build does not invent a zoom or a pin.

### How a change is made

- Rename “Pile” on every rug: change the label in `templates/registry.py`, then rebuild.
- Change how colours look: `templates/colours.py` and, if needed, the chip rules in `css/rug-id.css`.
- Add a field: null on every rug, a renderer, a line in `SHARED_FIELDS` or `CHECK_FIELDS`. The next build shows an empty slot until the guide has the words.
- Add a rug: append an object to `rugs.json`. The group index is generated from that list.
- Edit content in the JSON, then `python3 rug-id/build.py`.

### Migration that was run

`extract.py` read the hand-built Pages file and wrote the JSON, the schematic files, and the Baluch sheet partial. Counts from that file: 59 entries, 58 with six checks, Yomut as the whole-entry gap, 34 motif schematics kept (two drawings were only a single dealer piece and were not kept), dealer listings removed, dealer-attributed sentences removed or rewritten only where the guide already stated the point.

### Checks

- 59 articles, same ids and `data-region` values as the previous page.
- Site nav and jump nav unchanged. No `noindex`. Title and heading stay “Rug ID”.
- Intro is the work-in-progress paragraph.
- Baluch sheet bytes unchanged, still after the Baluch entry, still linked as `#baluch-sheet`.
- No dealer name, dealer domain, or asking-price list in the generated HTML, the JSON, the templates, or the partial.
- No personal name in those files.
- New references are department and collection pages that were fetched and returned a real page (see the source list in `page.json`). Bonhams answered 403 to this client and was confirmed from the department page text at that URL. The Met answered 429 to this client and was confirmed the same way. jozan.net returned a captcha, so it is not given a link; the research-sheet line still names it without a URL, as before.

## Estimate

About 4 to 5 hours across 3 sessions if each rug were edited by hand and the page were diffed field by field.

The faster path is the one this build uses: parse the existing page, apply one sanitizer, and render from templates. That is one working session for the data, the templates, and the generated page, plus a short check before publish. A later session can fill region, map, marks and weave once the guide has those words. Do not plan a Google Sheet or a client-side render for this.

## What in the spec is the slow path

- Typing 58 rugs into JSON. The extract script is the replacement.
- Rebuilding the Baluch sheet as nested JSON. It is one embed with its own drawings, so it stays a partial. The repeated entry fields are the ones that need a schema.
- A listings renderer. The listings are not part of the page, so there is no listings template to maintain.
- Keeping the old listings in the data file. That would republish them.
- A byte-for-byte HTML diff. A normalised check of ids, regions, nav, sheet, and banned strings matches the real risk.
- Screenshotting every entry. Checks, Ersari, Baluch, Yomut, and Senneh cover the layout, a full entry, the sheet, the whole-entry gap, and an in-field gap.
- Per-rug copies of the region, map, marks and weave markup. One renderer each.
- A sheet or a browser render as the source. The committed JSON and the local script stay the source, which is what the spec already preferred.

## What changed on the page

Dealer catalogue links, prices, and sentences that only described that catalogue are gone. Where the guide already stated the point, the sentence stays without the dealer attribution. Where it did not, the check is an empty slot. Yomut’s reason is “The guide has no Yomut section yet.” The Turkmen group note uses the same sentence.

Two schematics were not carried over: the Ziegler niche, which the page itself called one unusual piece rather than the usual drawing, and the Kazak latch-hook sheet, whose caption only named dealer motifs. Kazak still says “Large bold medallions.” Ziegler still says the airy floral designs.

Each entry ends with four shared empty slots: Region, Map, Identifying marks, Weave illustration. The six checks above them are unchanged in structure.

Sources drop the dealer collection and the currency-conversion link that existed for those prices. Added, after the existing guide sources: Bonhams, Christie’s, Sotheby’s, Rippon Boswell, the Textile Museum collections, the V&A textiles collection, the V&A carpet records, the V&A Ardabil Carpet article, the Met Department of Islamic Art, Hali, and Azadi’s Encyclopaedia Iranica article (already cited on the Baluch sheet).

## Researched fill, 3 Dec 2026

Empty knot, pile, colour and edge checks, Region, Identifying marks and Map were filled only where a fetched source states the point. Each filled sentence links its source inline, and every source is listed under Sources. Yomut now has an entry built from Encyclopaedia Iranica and the Oriental rug survey. Maps use the town or district named in the entry, with coordinates from the linked Wikipedia or Wikidata page, at zoom 6 with a pin. Region and Identifying marks accept the same text runs (strings and links) as the checks. Weave illustration stays empty for a later drawing pass. Anything a source did not state is still an empty slot.
