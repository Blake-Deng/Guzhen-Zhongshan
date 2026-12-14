"""Crop and mosaic 1 m SinoLC-1 land-cover labels on their original grid.

Run from the project root after downloading South_Guangdong.zip from
https://doi.org/10.5281/zenodo.7709281 (Li et al., 2023, CC BY 4.0).
Usage: python3 src/sinolc.py work/South_Guangdong.zip work/guzhen.tif
A directory containing the two extracted TIFFs is accepted instead.
Requires numpy, shapely and rasterio. No imagery downloads are implicit.
"""
import argparse
import json
from math import floor, ceil
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import numpy as np
import rasterio
from rasterio.features import geometry_mask
from rasterio.windows import from_bounds, Window
from shapely.geometry import shape


def crop(directory, output):
    bound = json.loads(Path("data/古镇镇界.geojson").read_text(encoding="utf-8"))["geometry"]
    extent = shape(bound).bounds
    labels = None
    for city in ("Zhongshan", "Jiangmen"):
        with rasterio.open(directory / f"South_Guangdong_{city}.tif") as source:
            if source.crs.to_epsg() != 4326 or source.nodata != 0:
                raise ValueError(f"Unexpected CRS or nodata in {city} tile")
            w = from_bounds(*extent, transform=source.transform)
            col, row = floor(w.col_off), floor(w.row_off)
            window = Window(col, row, ceil(w.col_off+w.width)-col, ceil(w.row_off+w.height)-row)
            current = source.window_transform(window)
            tile = source.read(1, window=window, boundless=True, fill_value=0)
            if labels is None:
                transform, colors = current, source.colormap(1)
                labels = np.zeros_like(tile)
                town = geometry_mask([bound], out_shape=tile.shape, transform=transform, invert=True)
            if tile.shape != labels.shape or not current.almost_equals(transform, precision=1e-10):
                raise ValueError(f"Different label grid in {city} tile")
            # Do not blur categorical labels. Prefer Zhongshan in any overlap.
            use = town & (labels == 0) & (tile != 0)
            labels[use] = tile[use]
            print(city, int(use.sum()), "pixels")
    output.parent.mkdir(parents=True, exist_ok=True)
    with rasterio.open(output, "w", driver="GTiff", width=labels.shape[1], height=labels.shape[0],
                       count=1, dtype="uint8", nodata=0, crs="EPSG:4326", transform=transform,
                       tiled=True, compress="deflate") as dest:
        dest.write(labels, 1)
        dest.write_colormap(1, colors)
        dest.update_tags(source="SinoLC-1, Li et al. (2023), CC BY 4.0, doi:10.5281/zenodo.7709281",
                         changes="Mosaic and crop, Guzhen boundary from OpenStreetMap contributors, ODbL 1.0")
    print("Guzhen land-cover histogram (0 is missing)", np.bincount(labels[town]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.source.is_dir():
        crop(args.source, args.output)
        return
    with TemporaryDirectory() as work, ZipFile(args.source) as archive:
        for city in ("Zhongshan", "Jiangmen"):
            name = f"South_Guangdong_{city}.tif"
            with archive.open(name) as source, (Path(work) / name).open("wb") as dest:
                shutil.copyfileobj(source, dest)
        crop(Path(work), args.output)


if __name__ == "__main__":
    main()
