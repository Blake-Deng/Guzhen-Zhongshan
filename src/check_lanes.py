"""Audit 2026 lanes after generating work/roads/obstacles.geojson.
Run from the repository root with Python 3.10+ and Shapely 2.1+.
Coordinates are local metres. All reported line indices are zero-based.
"""
import json
import math
from collections import Counter, defaultdict
from pathlib import Path
import shapely as s


def read(name):
    return json.loads(Path(name).read_text(encoding='utf-8'))


def xy(a):
    return list(zip(a[::2], a[1::2], strict=True))


def polygon(rings):
    return s.Polygon(xy(rings[0]), [xy(r) for r in rings[1:]]).buffer(0)


def segments(lines):
    for i, g in enumerate(lines):
        for a, b in zip(g.coords, g.coords[1:]):
            length = math.dist(a, b)
            if length:
                yield i, s.LineString([a,b]), ((b[0]-a[0])/length, (b[1]-a[1])/length)


def check(data):
    raw = read('data/model.json')
    town = polygon(raw['town'])
    roads = raw['roads'].copy()
    patch = read('data/road-updates.json')
    for i, row in zip(patch['remove'], patch['add']):
        roads[i] = row
    roads.extend(patch['add'][len(patch['remove']):])
    active = read('data/history/timeline.json')['frames']['2026']['roads']
    old = [s.LineString(xy(roads[i][2])) for i in active]
    estate = [polygon(r) for site in read('data/estates.json').values() for r in site['lanes']]
    anchors = [s.Point(pt) for pt in data.get('anchors', [])]
    blocks = [f for f in read('work/roads/obstacles.geojson')['features'] if f['properties']['type'] != 'lot']
    if not blocks or not data['lines']:
        raise ValueError('Missing obstacles or lane geometry')
    obstacles = [s.geometry.shape(f['geometry']) for f in blocks]

    count, metres, errors = Counter(), Counter(), defaultdict(list)
    lines, surfaces = [], []
    for i, (kind, width, a) in enumerate(data['lines']):
        if not (math.isfinite(width) and width > 0 and len(a) >= 4 and all(map(math.isfinite, a))):
            raise ValueError(f'Invalid width or coordinates for lane {i}')
        g = s.LineString(xy(a))
        if g.length == 0:
            raise ValueError(f'Empty lane {i}')
        lines.append(g)
        surfaces.append(g.buffer(width/2, cap_style='flat', join_style='mitre'))
        count[kind] += 1
        metres[kind] += g.length
        angles = [math.atan2(y2-y, x2-x) for (x,y), (x2,y2) in zip(g.coords,g.coords[1:])]
        if not g.is_simple or g.is_ring or any(math.cos(b-a)<-.17 for a,b in zip(angles,angles[1:])):
            errors['self-crossing or turn over 100 degrees'].append(i)
        if len(set(g.coords)) != len(g.coords):
            errors['repeated vertex'].append(i)
        if not town.covers(surfaces[-1]):
            errors['outside town'].append(i)

    for k in sorted(count):
        print('kind', k, count[k], 'lines', round(metres[k], 1), 'm')
    print('total', len(lines), 'lines', round(sum(metres.values()),1), 'm')
    for i,j in zip(*s.STRtree(obstacles).query(surfaces, predicate='intersects')):
        overlap = surfaces[i].intersection(obstacles[j]).area
        if overlap > 1e-8:
            errors['obstacle overlap (index, m², obstacle)'].append((int(i),round(overlap,6),blocks[j]['properties']))

    # A junction may be at any interior point, including where curves cross.
    tree = s.STRtree(lines)
    attached = set()
    for name, targets, tolerance in [('mapped',old,.15),('estate',estate,.2),('anchor',anchors,.15)]:
        direct = set(map(int,tree.query(targets,predicate='dwithin',distance=tolerance)[1])) if targets else set()
        attached.update(direct)
        print(name, len(direct), 'direct')
    todo = list(attached)
    while todo:
        i = todo.pop()
        for j in tree.query(lines[i],predicate='dwithin',distance=.15):
            if j not in attached:
                attached.add(j)
                todo.append(j)
    errors['disconnected'] = sorted(set(range(len(lines))) - attached)
    for i,pt in enumerate(data.get('stops', [])):
        if not town.covers(s.Point(pt)):
            errors['stop outside town'].append(i)

    # Distinct approaches at a junction are fine. Count only old pavement
    # followed within 30° of its local orientation, never the transversal width.
    beds, dirs = [], []
    for i, seg, unit in segments(old):
        beds.append(seg.buffer(roads[active[i]][1]/2, cap_style='flat'))
        dirs.append(unit)
    road_tree, along = s.STRtree(beds), Counter()
    for i, seg, (u,v) in segments(lines):
        nearby = [beds[j] for j in road_tree.query(seg, predicate='intersects')
                  if abs(u*dirs[j][0]+v*dirs[j][1])>=math.cos(math.pi/6)]
        if nearby:
            along[i] += seg.intersection(s.union_all(nearby)).length
    for i, length in along.items():
        if length >= 12 or length >= lines[i].length*.6:
            errors['parallel to old pavement (index, m)'].append((i,round(length,2)))
    for i,j in zip(*tree.query(lines, predicate='dwithin', distance=.4)):
        if i < j:
            a,b = sorted((lines[i],lines[j]),key=lambda g:g.length)
            # Includes reversed copies and overlapping fragments, but not
            # genuine T-junctions or very short shared approaches.
            if a.intersection(b).length > 1 or a.intersection(b.buffer(.4)).length >= a.length*.8:
                errors['duplicate pair'].append((int(i),int(j)))
    failures = {name:items for name,items in errors.items() if items}
    for name, items in failures.items():
        print(name,len(items),items[:30])
    if failures:
        raise SystemExit('Lane validation failed')
    print('Lane validation passed')


if __name__=='__main__':
    check(read('data/lanes.json'))
