"""Strip dealer-attributed sentences from Rug ID prose.

Chamonix House may inform the guide in the background. It is not cited, and
its listings, prices and piece-by-piece descriptions are not kept. A sentence
stays only when the guide states the point in its own words. If nothing of
the guide remains, the caller leaves a labelled empty slot.
"""

import re

APOS = "['\u2019]"

# Applied to the whole paragraph before sentences are split.
_PRE = [
    (
        rf"Chamonix{APOS}s examples are low pile, with holes, patches and frayed ends\. "
        r"The guide calls that typical of used antique Turkmen\.",
        "Used antique Turkmen are typically low pile, with holes, patches and frayed ends.",
    ),
    (
        rf"Bold geometric and tribal village motifs\. Tribal village is Chamonix{APOS}s wording\.",
        "Bold geometric motifs.",
    ),
    (
        r"Origin not stated by Chamonix\.",
        "The guide does not state an origin.",
    ),
    (rf", as on Chamonix{APOS}s example,", ""),
    (
        rf"Chamonix{APOS}s example has a reinforced underside, which the guide says can hide damage\.",
        "A reinforced underside can hide damage.",
    ),
    (
        r", including medallion types such as the Kasim Ushag, named by Chamonix, and",
        ", including medallion types and",
    ),
    (r", noted on one Chamonix piece", ""),
    (
        r"No Yomut pieces were listed on Chamonix at the time of reading, so Yomut has no section in the guide\.",
        "The guide has no Yomut section yet.",
    ),
    (
        r"No Yomut pieces were listed on Chamonix at the time of reading, so the guide has no Yomut section\.",
        "The guide has no Yomut section yet.",
    ),
    (rf"Pile worn down to the foundation is what Chamonix calls skinning\.\s*", ""),
    ('Small wall-hanging size, 4\'7" x 2\'4".', "Small wall-hanging size."),
]

_CONTINUATION = re.compile(
    r"^(?:"
    r"a smaller piece:"
    r"|condition notes on that piece"
    r"|another long runner has"
    r"|described as beat\b"
    r"|its product link calls"
    r"|one contemporary example has"
    r"|the antique example\b"
    r"|the antique soumak was listed"
    r"|the guide gives that as a reference point that antique soumaks"
    r"|are also named and are not drawn"
    r"|none were labelled nichols"
    r"|the compare-at field was blank"
    r")",
    re.I,
)

_NOT_DRAWN = re.compile(r"not drawn|not described|not further described", re.I)

_PALETTE_WITHHELD = (
    "does not give a general palette",
    "does not give one palette",
    "does not give a fuller palette",
    "does not name hues",
    "does not name a palette",
)


def _sentences(text):
    text = text.strip()
    if not text:
        return []
    return re.split(r"(?<=[.!?])\s+(?=[A-Z\u201c\"\u2018])", text)


def _related(sentence, dropped):
    if _CONTINUATION.match(sentence.strip()):
        return True
    if not _NOT_DRAWN.search(sentence):
        return False
    if re.search(r"\barchaic\b", sentence, re.I):
        return False

    def stems(value):
        out = set()
        for word in re.findall(r"[A-Za-z]{4,}", value.lower()):
            out.add(word[:5])
            if word.endswith("s") and len(word) > 4:
                out.add(word[:-1][:5])
        return out

    if stems(sentence) & stems(dropped):
        return True
    left, right = sentence.lower(), dropped.lower()
    for a, b in (("flower", "floral"), ("floral", "flower"), ("bird", "bird")):
        if a in left and b in right:
            return True
    return False


def clean_text(text):
    """Return prose with dealer citations removed. May be empty."""
    if not text:
        return ""
    cleaned = text
    for pattern, repl in _PRE:
        cleaned = re.sub(pattern, repl, cleaned)
    parts = _sentences(cleaned)
    kept = []
    dropped = []
    for part in parts:
        piece = part.strip()
        if not piece:
            continue
        low = piece.lower()
        dealer = "chamonix" in low or bool(_CONTINUATION.match(piece))
        if not dealer and dropped and _related(piece, " ".join(dropped)):
            dealer = True
        if dealer:
            dropped.append(piece)
            continue
        kept.append(piece)
    out = " ".join(kept)
    out = re.sub(r"[ \t]+", " ", out)
    out = re.sub(r"\s+([,.;:])", r"\1", out)
    out = re.sub(r"\s+", " ", out).strip()
    return out


def palette_withheld(text):
    low = (text or "").lower()
    return any(phrase in low for phrase in _PALETTE_WITHHELD)


def chip_supported(label, text):
    """True when the guide's remaining prose still names this chip."""
    if not label:
        return False
    scrubbed = re.sub(r"(?i)\bred flags?\b", " ", text or "")
    hay = scrubbed.lower()
    lab = label.lower().strip()
    if lab and lab in hay:
        return True
    hyphen = lab.replace(" ", "-")
    spaced = lab.replace("-", " ")
    if hyphen in hay or spaced in hay:
        return True
    words = [word for word in re.split(r"[\s-]+", lab) if len(word) > 3]
    return bool(words) and all(word in hay for word in words)


_GENERIC = {
    "drawing", "drawings", "pattern", "patterns", "motif", "motifs",
    "shape", "shapes", "design", "designs", "guide",
}


def _stem_in(word, text):
    forms = {word.lower()}
    if word.lower().endswith("s") and len(word) > 4:
        forms.add(word.lower()[:-1])
    else:
        forms.add(word.lower() + "s")
    hay = (text or "").lower()
    return any(re.search(rf"\b{re.escape(form)}\b", hay) for form in forms)


def _content_words(phrase):
    words = re.findall(r"[A-Za-z]{4,}", (phrase or "").lower())
    return [word for word in words if word not in _GENERIC]


def _phrase_supported(phrase, text):
    words = _content_words(phrase)
    if not words:
        return False
    return all(_stem_in(word, text) for word in words)


def _join_bits(bits):
    if len(bits) == 1:
        return bits[0]
    if len(bits) == 2:
        return f"{bits[0]} and {bits[1]}"
    return ", ".join(bits[:-1]) + " and " + bits[-1]


def _bit_supported(bit, text):
    words = _content_words(bit)
    if not words:
        return bit.lower() in (text or "").lower()
    return all(_stem_in(word, text) for word in words)


def clean_placeholder(placeholder, text):
    """Keep an in-field gap when the guide names the motif. Drop a dealer-only gap."""
    label = (placeholder.get("label") or "").strip()
    why = placeholder.get("why") or ""
    dealer = re.search(r"(?i)chamonix\s+(?:names|says|describes)\s+(.+?)\s+and does not", why)
    if dealer:
        named = dealer.group(1).strip()
        if _phrase_supported(named, text):
            return {"label": label, "why": re.sub(r"(?i)^chamonix", "The guide", why.strip())}
        if _phrase_supported(label, text):
            pretty = re.sub(r"\s+drawing$", "", label, flags=re.I)
            pretty = pretty[:1].lower() + pretty[1:]
            return {
                "label": label,
                "why": f"The guide names {pretty} and does not describe the drawing.",
            }
        return None
    if re.search(r"chamonix", why, re.I):
        return None
    match = re.search(r"The guide names (.+?) and does not", why)
    if not match:
        return {"label": label, "why": why}
    named = match.group(1)
    bits = [bit.strip() for bit in re.split(r",\s*|\s+and\s+", named) if bit.strip()]
    kept = [bit for bit in bits if _bit_supported(bit, text)]
    if kept == bits:
        return {"label": label, "why": why}
    if not kept:
        return None
    return {"label": label, "why": why.replace(named, _join_bits(kept), 1)}


def gap_if_only_absence(value):
    """A check that only says the guide is silent becomes an empty slot."""
    if not isinstance(value, dict) or set(value) != {"text"}:
        return value
    text = value.get("text")
    if not isinstance(text, str):
        return value
    stripped = text.strip()
    if stripped.count(".") > 1:
        return value
    low = stripped.lower()
    absent = low.startswith("the guide does not") or (
        low.startswith("a general") and "not described" in low
    )
    if not absent:
        return value
    if not stripped.endswith("."):
        stripped += "."
    return {"empty": True, "why": stripped}


def drop_schematic(caption):
    """A drawing of one dealer's unusual piece is not the type schematic."""
    return "not the usual ziegler" in (caption or "").lower()


_LINK_RE = re.compile("\ue000(\\d+)\ue001")


def clean_runs(runs):
    """Clean text, preserving link markers that sit in a kept sentence."""
    if not runs:
        return []
    if isinstance(runs, str):
        runs = [runs]
    links = []
    parts = []
    for run in runs:
        if isinstance(run, str):
            parts.append(run)
        elif isinstance(run, dict) and run.get("href"):
            links.append(run)
            parts.append(f"\ue000{len(links) - 1}\ue001")
        else:
            parts.append(str(run))
    cleaned = clean_text("".join(parts))
    out = []
    position = 0
    for match in _LINK_RE.finditer(cleaned):
        chunk = cleaned[position:match.start()]
        if chunk:
            out.append(chunk)
        out.append(links[int(match.group(1))])
        position = match.end()
    tail = cleaned[position:]
    if tail:
        out.append(tail)
    return [item for item in out if not (isinstance(item, str) and not item.strip())]
