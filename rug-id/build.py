#!/usr/bin/env python3
"""Build rug-id/index.html from rug-id/data and the shared field templates.

    python3 rug-id/build.py

Edit the JSON, then run this. Do not edit the generated HTML by hand.
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from draw.write import emit  # noqa: E402
from templates.page import render  # noqa: E402


def main():
    emit()
    page = json.loads((ROOT / "data" / "page.json").read_text(encoding="utf-8"))
    rugs = json.loads((ROOT / "data" / "rugs.json").read_text(encoding="utf-8"))
    html = render(page, rugs)
    destination = ROOT / "index.html"
    destination.write_text(html, encoding="utf-8")
    print(f"wrote {destination} ({len(html)} bytes, {len(rugs)} rugs)")


if __name__ == "__main__":
    main()
