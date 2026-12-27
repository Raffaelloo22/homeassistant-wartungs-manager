"""Render the two README badges from paginated GitHub release data."""

import json
import sys
from pathlib import Path


def total_downloads(pages):
    counts = [
        asset["download_count"]
        for page in pages
        for release in page
        if not release["draft"] and not release["prerelease"]
        for asset in release["assets"]
        if asset["name"] == "ha_wartung.zip" and asset["state"] == "uploaded"
    ]
    if not counts or any(type(n) is not int or n < 0 for n in counts):
        raise ValueError("Missing or invalid ZIP download data")
    return sum(counts)


def badge(label, count):
    size = 16 + 8 * len(str(count))
    width = 110 + size
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="20" role="img" aria-label="{label}: {count}">
  <title>{label}: {count}</title>
  <clipPath id="corners"><rect width="{width}" height="20" rx="3"/></clipPath>
  <g clip-path="url(#corners)">
    <rect width="110" height="20" fill="#555"/>
    <rect x="110" width="{size}" height="20" fill="#126d77"/>
  </g>
  <g font-family="Verdana,DejaVu Sans,sans-serif" font-size="11" fill="#fff" text-anchor="middle">
    <text x="55" y="14">{label}</text>
    <text x="{110 + size // 2}" y="14">{count}</text>
  </g>
</svg>
"""


if __name__ == "__main__":
    total = total_downloads(json.load(sys.stdin))
    for language, title in (("de", "ZIP-Downloads"), ("en", "ZIP downloads")):
        (Path(sys.argv[1]) / f"downloads-{language}.svg").write_text(
            badge(title, total), encoding="utf-8"
        )
    print(f"ZIP downloads: {total}")
