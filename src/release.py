"""Build a static site with a separate download for the derivative map data."""
from io import BytesIO
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

root = Path(__file__).resolve().parents[1]
output = root.parent / "灯都古镇-V1.3-发布包.zip"
data = root / "data"

# Distribute the map layers and their source notes, excluding build files,
# scene renders and any local reference images.
paths = [root / "SOURCES.md", root / "THIRDPARTY.txt", root / "LICENSE"]
paths.extend(p for p in data.iterdir() if p.suffix in {".json", ".geojson", ".md"})
paths.extend(p for p in (data / "history").iterdir() if p.suffix in {".json", ".webp"})
payload = BytesIO()
with ZipFile(payload, "w", ZIP_DEFLATED, compresslevel=9) as bundle:
    for path in sorted(paths):
        name = path.relative_to(root).as_posix()
        contents = path.read_bytes()
        if path.suffix == ".md":
            # The website package omits the development scripts.
            contents = re.sub(r"\[([^\]]+)\]\(((?:\.\./)?src/[^)]+)\)", r"\1（\2）", contents.decode("utf-8"))
        # A fixed timestamp prevents needless changes to the checked-in data ZIP.
        bundle.writestr(ZipInfo(name), contents, compress_type=ZIP_DEFLATED, compresslevel=9)

html = (root / "dist/index.html").read_text(encoding="utf-8")
marker = "<!--RELEASE_DATA-->"
if html.count(marker) != 1:
    raise ValueError("Missing release download slot in index.html")
repo = "https://github.com/Blake-Deng/Guzhen-Zhongshan"
link = (
    '<p><a href="guzhen-data.zip" download>下载地图数据、来源说明与许可</a>（ZIP）</p>'
    f'<p><a href="{repo}" target="_blank" rel="noopener">GitHub 源码</a> · '
    f'<a href="{repo}/issues/new" target="_blank" rel="noopener">提交地图纠错</a></p>'
)
page = html.replace(marker, link).encode("utf-8")
docs = root / "docs"
docs.mkdir(exist_ok=True)
(docs / ".nojekyll").touch()
(docs / "index.html").write_bytes(page)
(docs / "guzhen-data.zip").write_bytes(payload.getvalue())
with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=9) as site:
    site.writestr("index.html", page)
    site.writestr("guzhen-data.zip", payload.getvalue(), compress_type=ZIP_STORED)
print(output, output.stat().st_size, "bytes")
