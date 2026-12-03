#!/usr/bin/env python3
"""Read the current rug-id/index.html once and write the data files.

Run this only against the hand-built page, before build.py replaces it.
Dealer listings and citations are dropped here. They are not stored.
"""

import json
import re
import sys
from html import unescape
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from sanitize import (  # noqa: E402
    chip_supported,
    clean_placeholder,
    clean_runs,
    clean_text,
    drop_schematic,
    gap_if_only_absence,
    palette_withheld,
)
from templates.empty_slot import esc, esc_attr  # noqa: E402

FIELD_LABELS = {
    "Knot": "knot",
    "Pile": "pile",
    "Structure": "structure",
    "Motifs": "motifs",
    "Colours": "colours",
    "Edges": "edges",
}
SKIP_NOTES = {"Chamonix retail asks", "Prices in this key"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

NEW_SOURCES = [
    (
        "https://www.bonhams.com/department/RUG/carpets-rugs-and-tapestries/",
        "Bonhams: Carpets, Rugs and Tapestries",
        "Auction department.",
    ),
    (
        "https://www.christies.com/en/departments/rugs-and-carpets",
        "Christie’s: Rugs and Carpets",
        "Auction department.",
    ),
    (
        "https://www.sothebys.com/en/departments/rugs-carpets",
        "Sotheby’s: Rugs and Carpets",
        "Auction department.",
    ),
    (
        "https://www.rippon-boswell-wiesbaden.de/",
        "Rippon Boswell & Co.",
        "Wiesbaden auction house.",
    ),
    (
        "https://museum.gwu.edu/collections",
        "The George Washington University Museum and The Textile Museum: collections",
        "",
    ),
    (
        "https://www.vam.ac.uk/collections/textiles",
        "Victoria and Albert Museum: textiles collection",
        "Includes carpets.",
    ),
    (
        "https://collections.vam.ac.uk/search/?kw_object_type=Carpet",
        "Victoria and Albert Museum: carpet records",
        "",
    ),
    (
        "https://www.vam.ac.uk/articles/the-ardabil-carpet",
        "Victoria and Albert Museum: The Ardabil Carpet",
        "",
    ),
    (
        "https://www.metmuseum.org/departments/islamic-art",
        "The Metropolitan Museum of Art: Department of Islamic Art",
        "",
    ),
    (
        "https://www.hali.com/",
        "Hali",
        "Magazine of antique carpet and textile art.",
    ),
    (
        "https://www.iranicaonline.org/articles/baluchistan-v/",
        "Siawosch Azadi, “Baluchistan v. Baluch Carpets,” Encyclopaedia Iranica",
        "",
    ),
]


class Builder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = {"tag": "#", "attrs": {}, "children": []}
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = {"tag": tag, "attrs": dict(attrs), "children": []}
        self.stack[-1]["children"].append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        node = {"tag": tag, "attrs": dict(attrs), "children": []}
        self.stack[-1]["children"].append(node)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index]["tag"] == tag:
                del self.stack[index:]
                return

    def handle_data(self, data):
        if data:
            self.stack[-1]["children"].append(data)


def classes(node):
    return set((node.get("attrs") or {}).get("class", "").split())


def plain(node):
    if isinstance(node, str):
        return node
    return "".join(plain(child) for child in node.get("children") or [])


def elements(node, tag=None):
    found = []
    for child in node.get("children") or []:
        if isinstance(child, str):
            continue
        if tag is None or child["tag"] == tag:
            found.append(child)
    return found


def first(node, tag, class_name=None):
    for child in node.get("children") or []:
        if isinstance(child, str) or child["tag"] != tag:
            continue
        if class_name and class_name not in classes(child):
            continue
        return child
    return None


def slice_div(html, start):
    index = start
    depth = 0
    length = len(html)
    while index < length:
        if html.startswith("<div", index) and (index + 4 >= length or html[index + 4] in " \t\n>/"):
            depth += 1
            index = html.find(">", index) + 1
            continue
        if html.startswith("</div>", index):
            depth -= 1
            index += 6
            if depth == 0:
                return html[start:index], index
        index += 1
    raise SystemExit("Baluch sheet div did not close")


def runs_plain(runs):
    if isinstance(runs, str):
        return runs
    parts = []
    for run in runs or []:
        if isinstance(run, str):
            parts.append(run)
        elif isinstance(run, dict):
            parts.append(run.get("text") or "")
    return "".join(parts)


def html_runs(runs):
    if isinstance(runs, str):
        return esc(runs)
    parts = []
    for run in runs or []:
        if isinstance(run, str):
            parts.append(esc(run))
        elif isinstance(run, dict) and run.get("href"):
            parts.append(f'<a href="{esc_attr(run.get("href") or "")}">{esc(run.get("text") or "")}</a>')
    return "".join(parts)


def normalize_runs(runs):
    out = []
    for run in runs:
        if isinstance(run, str):
            if out and isinstance(out[-1], str):
                out[-1] += run
            else:
                out.append(run)
        else:
            out.append(run)
    if out and isinstance(out[0], str):
        out[0] = out[0].lstrip()
    if out and isinstance(out[-1], str):
        out[-1] = out[-1].rstrip()
    return [run for run in out if not (isinstance(run, str) and run == "")]


def text_runs(node, skip_label=False):
    runs = []
    for child in node.get("children") or []:
        if isinstance(child, str):
            runs.append(child)
            continue
        if skip_label and child["tag"] == "span" and "rk-lab" in classes(child):
            continue
        if child["tag"] == "a":
            runs.append({"href": child["attrs"].get("href", ""), "text": plain(child).strip()})
            continue
        runs.append(plain(child))
    return normalize_runs(runs)


def stored_text(runs):
    cleaned = clean_runs(runs)
    if not cleaned:
        return None
    if len(cleaned) == 1 and isinstance(cleaned[0], str):
        return cleaned[0]
    return cleaned


def empty_label(div):
    spans = [plain(child).strip() for child in elements(div, "span")]
    return spans[1] if len(spans) > 1 else (spans[0] if spans else "")


def find_desc(node, tag, class_name=None):
    for child in node.get("children") or []:
        if isinstance(child, str):
            continue
        if child["tag"] == tag and (class_name is None or class_name in classes(child)):
            return child
        found = find_desc(child, tag, class_name)
        if found:
            return found
    return None


def parse_chips(ul):
    chips = []
    for item in elements(ul, "li"):
        chip = find_desc(item, "span", "rk-chip")
        caption = find_desc(item, "figcaption")
        if not chip:
            continue
        chips.append({
            "swatch": (chip.get("attrs") or {}).get("data-swatch") or "",
            "label": plain(caption).strip() if caption else "",
        })
    return chips


def parse_dd(dd):
    flow = []
    buffer = []

    def flush():
        runs = normalize_runs(buffer)
        buffer.clear()
        if runs:
            flow.append({"text": runs})

    children = dd.get("children") or []
    index = 0
    while index < len(children):
        child = children[index]
        if isinstance(child, str):
            buffer.append(child)
            index += 1
            continue
        if child["tag"] == "a":
            buffer.append({"href": child["attrs"].get("href", ""), "text": plain(child).strip()})
            index += 1
            continue
        if child["tag"] == "ul" and "rk-chips" in classes(child):
            flush()
            flow.append({"chips": parse_chips(child)})
            index += 1
            continue
        if child["tag"] == "div" and "rk-empty" in classes(child):
            flush()
            why = ""
            if index + 1 < len(children):
                nxt = children[index + 1]
                if isinstance(nxt, dict) and nxt["tag"] == "p" and "rk-why" in classes(nxt):
                    why = plain(nxt).strip()
                    index += 1
            flow.append({"placeholder": {"label": empty_label(child), "why": why}})
            index += 1
            continue
        if child["tag"] == "p" and "rk-why" in classes(child):
            index += 1
            continue
        buffer.append(plain(child))
        index += 1
    flush()
    return flow


def compact(flow):
    if not flow:
        return None
    joined = []
    for item in flow:
        if "text" in item and joined and "text" in joined[-1]:
            joined[-1]["text"] = normalize_runs(joined[-1]["text"] + item["text"])
        else:
            joined.append(item)
    order = {"chips": 0, "text": 1, "ph": 2}
    kinds = []
    for item in joined:
        if "chips" in item:
            kinds.append("chips")
        elif "text" in item:
            kinds.append("text")
        else:
            kinds.append("ph")
    if kinds != sorted(kinds, key=lambda kind: order[kind]):
        return {"flow": joined}
    out = {}
    chips = []
    texts = []
    placeholders = []
    for item in joined:
        if "chips" in item:
            chips.extend(item["chips"])
        elif "text" in item:
            texts.extend(item["text"])
        else:
            placeholders.append(item["placeholder"])
    if chips:
        out["chips"] = chips
    if texts:
        out["text"] = texts[0] if len(texts) == 1 and isinstance(texts[0], str) else texts
    if placeholders:
        out["placeholders"] = placeholders
    return out or None


def sanitize_check(value, field_label):
    if value is None:
        return None
    if value.get("empty"):
        why = clean_text(value.get("why") or "")
        if not why or "chamonix" in why.lower() or why == "Not in the source.":
            return None
        return {"empty": True, "why": why}
    blob_parts = []
    cleaned = []
    for item in value.get("flow") or []:
        if "text" in item:
            runs = clean_runs(item["text"])
            if runs:
                cleaned.append({"text": runs})
                blob_parts.append(runs_plain(runs))
        elif "chips" in item:
            cleaned.append(item)
        elif "placeholder" in item:
            cleaned.append(item)
    blob = " ".join(blob_parts)
    kept = []
    for item in cleaned:
        if "chips" in item:
            if palette_withheld(blob):
                continue
            chips = [chip for chip in item["chips"] if chip_supported(chip.get("label"), blob)]
            if chips:
                kept.append({"chips": chips})
            continue
        if "placeholder" in item:
            placeholder = clean_placeholder(item["placeholder"], blob)
            if placeholder:
                kept.append({"placeholder": placeholder})
            continue
        kept.append(item)
    # A lone placeholder whose label is the field name is the whole check.
    if len(kept) == 1 and "placeholder" in kept[0]:
        placeholder = kept[0]["placeholder"]
        if placeholder.get("label") in FIELD_LABELS or placeholder.get("label") == field_label:
            why = placeholder.get("why") or "Not in the source."
            if why == "Not in the source.":
                return None
            return {"empty": True, "why": why}
    return gap_if_only_absence(compact(kept))


def note_label(node):
    span = first(node, "span", "rk-lab")
    return plain(span).strip() if span else ""


def clean_svg(raw, fallback):
    def sub(tag, source):
        pattern = re.compile(rf"(<{tag}\b[^>]*>)(.*?)(</{tag}>)", re.S)

        def repl(match):
            inner = clean_text(unescape(match.group(2)))
            if not inner:
                inner = fallback or "Schematic"
            return match.group(1) + esc(inner) + match.group(3)

        return pattern.sub(repl, source, count=1)

    return sub("desc", sub("title", raw))


def parse_terms(node):
    terms = []
    children = [child for child in elements(node, "p")]
    index = 0
    while index + 1 < len(children):
        term = plain(children[index]).strip()
        definition = clean_text(plain(children[index + 1]).strip())
        index += 2
        if term.lower() == "beat":
            continue
        if not definition or "chamonix" in definition.lower():
            continue
        terms.append({"term": term, "definition": definition})
    return terms


def main():
    source_path = ROOT / "index.html"
    html = source_path.read_text(encoding="utf-8")
    warnings = []

    sheet_at = html.find('<div class="br-embed"')
    if sheet_at < 0:
        raise SystemExit("Baluch sheet not found")
    sheet, sheet_end = slice_div(html, sheet_at)
    if "chamonix" in sheet.lower():
        raise SystemExit("Baluch sheet still cites the dealer; it was not rewritten")
    partial_dir = ROOT / "partials"
    partial_dir.mkdir(exist_ok=True)
    (partial_dir / "baluch-sheet.html").write_text(sheet.strip() + "\n", encoding="utf-8")
    html = html[:sheet_at] + '<div id="baluch-sheet-slot"></div>' + html[sheet_end:]

    svgs = []

    def swap_svg(match):
        svgs.append(match.group(0))
        return f'<x-svg data-i="{len(svgs) - 1}"></x-svg>'

    html = re.sub(r"<svg\b[^>]*>.*?</svg>", swap_svg, html, flags=re.S)

    parser = Builder()
    parser.feed(html)
    main_node = None
    for node in parser.root["children"]:
        if isinstance(node, str):
            continue
        if node["tag"] == "html":
            body = first(node, "body")
            sheet_node = first(body, "div") if body else None
            main_node = first(sheet_node, "main") if sheet_node else None
    if main_node is None:
        raise SystemExit("main.rk-page not found")

    nav_match = re.search(r'<nav class="bk-nav".*?</nav>', source_path.read_text(encoding="utf-8"), re.S)
    # Re-read nav from the original file, not the svg-stripped copy.
    original = source_path.read_text(encoding="utf-8")
    nav = re.search(r'<nav class="bk-nav".*?</nav>', original, re.S).group(0)
    jump = re.search(r'<nav class="rk-jump".*?</nav>', original, re.S).group(0)
    lead = first(main_node, "p", "rk-lead")
    intro = plain(lead).strip() if lead else ""

    schem_dir = ROOT / "data" / "schematics"
    schem_dir.mkdir(parents=True, exist_ok=True)
    used_names = set()

    def write_svg(raw, preferred, caption):
        name = preferred
        stem = name[:-4] if name.endswith(".svg") else name
        suffix = 2
        while name in used_names:
            name = f"{stem}-{suffix}.svg"
            suffix += 1
        used_names.add(name)
        text = clean_svg(raw, caption).strip() + "\n"
        (schem_dir / name).write_text(text, encoding="utf-8")
        return f"data/schematics/{name}"

    def parse_figure(figure, file_stem):
        style = (figure.get("attrs") or {}).get("style")
        empty = first(figure, "div", "rk-empty")
        caption_node = first(figure, "figcaption")
        caption = clean_text(plain(caption_node).strip()) if caption_node else ""
        if empty is not None:
            label = empty_label(empty)
            aria = (empty.get("attrs") or {}).get("aria-label") or ""
            prefix = f"Empty slot. {label}. "
            why = aria[len(prefix):] if aria.startswith(prefix) else ""
            why = clean_text(why) or why
            if "chamonix" in why.lower():
                why = "Not in the source."
            slot = {"label": label, "why": why}
            out = {"slot": slot, "caption": caption}
            if style:
                out["style"] = style
            return out
        holder = first(figure, "x-svg")
        if holder is None:
            warnings.append(f"figure without svg ({file_stem})")
            return None
        raw = svgs[int(holder["attrs"]["data-i"])]
        original_caption = plain(caption_node).strip() if caption_node else ""
        if drop_schematic(original_caption) or not caption:
            return None
        title = re.search(r'<title\b[^>]*\bid="([^"]+)"', raw)
        stem = file_stem
        if title and file_stem.startswith("page-"):
            stem = title.group(1)
        rel = write_svg(raw, f"{stem}.svg", caption)
        out = {"svg": rel, "caption": caption}
        if style:
            out["style"] = style
        return out

    def parse_blocks(section, stem):
        blocks = []
        figure_n = 0
        for child in section.get("children") or []:
            if isinstance(child, str) or child["tag"] == "h2":
                continue
            if child["tag"] == "p" and "rk-note" in classes(child):
                label = note_label(child)
                if label in SKIP_NOTES:
                    continue
                body = stored_text(text_runs(child, skip_label=True))
                if not body:
                    continue
                block = {"type": "note", "html": html_runs(body) if not isinstance(body, str) else esc(body)}
                if label:
                    block["label"] = label
                blocks.append(block)
            elif child["tag"] == "div" and "rk-row" in classes(child):
                figures = []
                for figure in elements(child, "figure"):
                    figure_n += 1
                    parsed = parse_figure(figure, f"{stem}-{figure_n}")
                    if parsed:
                        figures.append(parsed)
                if figures:
                    blocks.append({"type": "row", "figures": figures})
            elif child["tag"] == "figure":
                figure_n += 1
                parsed = parse_figure(child, f"{stem}-{figure_n}")
                if parsed:
                    blocks.append({"type": "figure", "figure": parsed})
            elif child["tag"] == "div" and "rk-terms" in classes(child):
                blocks.append({"type": "glossary", "terms": parse_terms(child)})
        return blocks

    def parse_article(article, group_id):
        rug_id = article["attrs"].get("id") or ""
        rug = {
            "id": rug_id,
            "name": plain(first(article, "h3")).strip(),
            "group": group_id,
            "regionSlug": article["attrs"].get("data-region") or "other",
            "region": None,
            "map": None,
            "identifyingMarks": None,
            "weaveIllustration": None,
        }
        checks_node = None
        for child in article.get("children") or []:
            if isinstance(child, str):
                continue
            if child["tag"] == "dl" and "rk-checks" in classes(child):
                checks_node = child
        if checks_node is None:
            empty = first(article, "div", "rk-empty")
            why_node = first(article, "p", "rk-why")
            why = clean_text(plain(why_node).strip() if why_node else plain(empty).strip())
            if "chamonix" in why.lower() or not why:
                why = "The guide has no Yomut section yet." if rug_id == "yomut" else "Not in the source."
            rug["emptyEntry"] = True
            rug["why"] = why
            return rug
        origin = first(article, "p", "rk-origin")
        if origin is not None:
            rug["origin"] = stored_text(text_runs(origin, skip_label=True))
        for child in article.get("children") or []:
            if isinstance(child, str) or child["tag"] != "div" or "rk-row" not in classes(child):
                continue
            figure = first(child, "figure")
            if figure is None:
                continue
            parsed = parse_figure(figure, rug_id)
            if parsed and parsed.get("svg"):
                rug["schematic"] = {"src": parsed["svg"], "caption": parsed.get("caption") or ""}
        checks = {}
        for cell in elements(checks_node, "div"):
            if "rk-check" not in classes(cell):
                continue
            label = plain(first(cell, "dt")).strip()
            key = FIELD_LABELS.get(label)
            if not key:
                warnings.append(f"{rug_id}: unknown check {label}")
                continue
            dd = first(cell, "dd")
            raw = {"flow": parse_dd(dd)} if dd is not None else {"flow": []}
            # Whole-field gap before sanitizing, so the field label is not kept as a drawing.
            only = [item for item in raw["flow"] if "placeholder" in item or "chips" in item or "text" in item]
            textish = [item for item in only if "text" in item and runs_plain(item["text"]).strip()]
            if len(only) == 1 and "placeholder" in only[0] and not textish:
                placeholder = only[0]["placeholder"]
                if placeholder.get("label") == label:
                    raw = {"empty": True, "why": placeholder.get("why") or "Not in the source."}
            checks[key] = sanitize_check(raw, label)
        for key in FIELD_LABELS.values():
            checks.setdefault(key, None)
        rug["checks"] = checks
        extras = []
        for child in article.get("children") or []:
            if isinstance(child, str) or child["tag"] != "p" or "rk-note" not in classes(child):
                continue
            label = note_label(child)
            if label in SKIP_NOTES:
                continue
            text = stored_text(text_runs(child, skip_label=True))
            if label == "Notable":
                rug["notable"] = text
            elif label == "Red flags":
                rug["redFlags"] = text
            elif text:
                extras.append({"label": label, "text": text})
        if extras:
            rug["extraNotes"] = extras
        if "notable" not in rug:
            rug["notable"] = None
        if "redFlags" not in rug:
            rug["redFlags"] = None
        return rug

    page = {
        "title": "Rug ID — databaseprojects",
        "heading": "Rug ID",
        "intro": intro,
        "nav": nav,
        "jumpNav": jump,
        "assets": {
            "siteCss": "../css/site.css?v=20261011a",
            "rugCss": "../css/rug-id.css?v=20261203a",
            "regionCss": "../css/region-timeline.css?v=20261202c",
            "rugJs": "../js/rug-id.js?v=20261202d",
            "regionJs": "../js/region-timeline.js?v=20261202d",
        },
        "groups": [],
        "sources": [],
    }
    rugs = []
    for section in elements(main_node, "section"):
        section_id = section["attrs"].get("id") or ""
        heading = plain(first(section, "h2")).strip()
        if section_id == "checks":
            page["checks"] = {"heading": heading, "blocks": parse_blocks(section, "page-checks")}
        elif section_id == "pile-knot-weave":
            page["pile"] = {"heading": heading, "blocks": parse_blocks(section, "page-pile")}
        elif "rk-group" in classes(section):
            note_node = first(section, "p", "rk-note")
            group = {
                "id": section_id,
                "heading": heading,
                "note": clean_text(plain(note_node).strip()) if note_node else "",
            }
            for child in section.get("children") or []:
                if isinstance(child, str):
                    continue
                if child["tag"] == "article":
                    rugs.append(parse_article(child, section_id))
                elif child["tag"] == "div" and child["attrs"].get("id") == "baluch-sheet-slot":
                    group["insertAfter"] = "baluch"
                    group["partial"] = "partials/baluch-sheet.html"
            page["groups"].append(group)
        elif section_id == "sources":
            listing = first(section, "ol")
            items = []
            for item in elements(listing, "li"):
                blob = plain(item)
                hrefs = " ".join(
                    child["attrs"].get("href", "")
                    for child in elements(item, "a")
                )
                low = (blob + hrefs).lower()
                if "chamonix" in low or "frankfurter.app" in low:
                    continue
                body = stored_text(text_runs(item, skip_label=False))
                # stored_text runs clean_text, which is safe: these lines do not use the dealer name.
                html_item = html_runs(body) if not isinstance(body, str) else esc(body or "")
                if html_item.strip():
                    items.append({"html": html_item})
            for href, title, tail in NEW_SOURCES:
                html_item = f'<a href="{esc_attr(href)}">{esc(title)}</a>'
                if tail:
                    html_item += ". " + esc(tail)
                else:
                    html_item += "."
                items.append({"html": html_item})
            page["sources"] = items

    data = ROOT / "data"
    data.mkdir(exist_ok=True)
    (data / "page.json").write_text(json.dumps(page, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (data / "rugs.json").write_text(json.dumps(rugs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    full = [rug for rug in rugs if not rug.get("emptyEntry")]
    schematics = [rug for rug in rugs if rug.get("schematic")]
    print(f"rugs {len(rugs)} full {len(full)} schematics {len(schematics)}")
    print(f"groups {len(page['groups'])} sources {len(page['sources'])} svgs extracted {len(svgs)}")
    if warnings:
        print("WARNINGS")
        for warning in warnings:
            print(" -", warning)
    banned = []

    def walk(value, path):
        if isinstance(value, str) and "chamonix" in value.lower():
            banned.append(path)
        elif isinstance(value, dict):
            for key, item in value.items():
                walk(item, f"{path}.{key}")
        elif isinstance(value, list):
            for index, item in enumerate(value):
                walk(item, f"{path}[{index}]")

    walk(page, "page")
    walk(rugs, "rugs")
    sheet_text = (partial_dir / "baluch-sheet.html").read_text(encoding="utf-8")
    if "chamonix" in sheet_text.lower():
        banned.append("partial")
    print("banned leftovers", len(banned))
    for path in banned[:30]:
        print(" ", path)


if __name__ == "__main__":
    main()
