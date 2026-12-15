"""Check the new map, its embedded model and the public data ZIP."""
import base64
import gzip
from filecmp import cmp
import json
from pathlib import Path
import re
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
site = root / "docs"
page = (site / "index.html").read_text(encoding="utf-8")
offline = (root / "dist/index.html").read_text(encoding="utf-8")

for text in (page, offline):
    for marker in ("/*BUNDLE*/", "<!--DATA_LICENSE-->"):
        if marker in text:
            raise ValueError(f"Unresolved template marker {marker}")
    match = re.search(r'const PACK="([^"]+)"', text)
    if not match:
        raise ValueError("Missing embedded model")
    scene = json.loads(gzip.decompress(base64.b64decode(match[1], validate=True)))
    if not scene["build"] or not scene["timeline"]["frames"]:
        raise ValueError("Missing buildings or historical layers")

if "<!--RELEASE_DATA-->" in page:
    raise ValueError("Missing published download links")
for link in ('href="guzhen-data.zip"', '/discussions"', '/CONTRIBUTORS.md"', 'id="contributors"'):
    if link not in page:
        raise ValueError(f"Missing community or data link {link}")

with ZipFile(site / "guzhen-data.zip") as archive:
    corrupt = archive.testzip()
    if corrupt:
        raise ValueError(f"Corrupt ZIP member {corrupt}")
    required = {"LICENSE", "SOURCES.md", "THIRDPARTY.txt", "data/model.json",
                "data/history/timeline.json", "data/lanes.json", "data/district-places.json"}
    required.update(f"data/history/{year}.webp" for year in scene["timeline"]["frames"])
    missing = required.difference(archive.namelist())
    if missing:
        raise ValueError(f"Missing ZIP members {sorted(missing)}")
    for name in archive.namelist():
        if name.endswith((".json", ".geojson", ".webp")) and archive.read(name) != (root / name).read_bytes():
            raise ValueError(f"Stale data in ZIP: {name}")
    print(f"Map and offline HTML verified. ZIP contains {len(archive.namelist())} files.")

if 'href="film/"' not in page:
    raise ValueError("Missing film link from the map")
film = site / "film"
player = (film / "index.html").read_text(encoding="utf-8")
assets = {"index.html", "poster.jpg", "guzhen.mp4", "share.mp4", "dialogue.srt"}
for directory in (film, root / "film/site"):
    actual = {p.name for p in directory.iterdir() if not p.name.startswith(".")}
    if actual != assets:
        raise ValueError(f"Unexpected film contents in {directory}: {actual ^ assets}")
for asset in sorted(assets):
    target = film / asset
    if asset != "index.html" and f'"{asset}"' not in player:
        raise ValueError(f"Unlinked film file: {asset}")
    if not cmp(target, root / "film/site" / asset, shallow=False):
        raise ValueError(f"Stale film file: {asset}")
    if target.suffix == ".mp4":
        with target.open("rb") as stream:
            if stream.read(8)[4:] != b"ftyp":
                raise ValueError(f"Invalid MP4: {asset}")
print("Film player, both MP4s, subtitles and poster verified.")
