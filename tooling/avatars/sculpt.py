"""Clay as numbers: soft shapes that melt into each other, turned into one fine mesh and painted."""

import bpy
import numpy as np

FINE = 0.012
#: Blocks of this many small cells are looked at first, and only those near the surface are cut fine.
BLOCK = 5


def clamp(value, low=0.0, high=1.0):
    return np.minimum(high, np.maximum(low, value))


def ease(value, start, end):
    share = clamp((value - start) / (end - start))
    return share * share * (3 - 2 * share)


def bell(value, width):
    return np.exp(-((value / width) ** 2))


def length(v):
    return np.sqrt((v * v).sum(-1))


def turned(x=0.0, y=0.0, z=0.0):
    """A turn around each axis, in radians, as a matrix whose columns are the turned axes."""
    (cx, sx), (cy, sy), (cz, sz) = [(np.cos(a), np.sin(a)) for a in (x, y, z)]
    return (
        np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
        @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
        @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    )


class Shape:
    """A distance to something, and the ball it lies in, so nobody measures it from afar."""

    def __init__(self, measure, at, reach):
        self.measure, self.at, self.reach = measure, np.asarray(at, float), reach

    def __call__(self, p):
        return self.measure(p)


def ellipsoid(at, size, turn=None):
    at = np.asarray(at, float)
    size = np.full(3, size, float) if np.isscalar(size) else np.asarray(size, float)

    def measure(p):
        q = p - at
        if turn is not None:
            q = q @ turn
        near = length(q / size)
        return near * (near - 1) / np.maximum(length(q / (size * size)), 1e-6)

    return Shape(measure, at, size.max())


def smooth_line(points, count):
    """A soft line through points of any number of numbers: places, or places with a thickness."""
    points = np.asarray(points, float)
    padded = np.vstack([2 * points[0] - points[1], points, 2 * points[-1] - points[-2]])
    at = np.linspace(0, len(points) - 1 - 1e-9, count)
    i = at.astype(int)
    t = (at - i)[:, None]
    a, b, c, d = padded[i], padded[i + 1], padded[i + 2], padded[i + 3]
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)


def tube(points, count=14, flat=None):
    """A soft worm through `(x, y, z, thickness)`. `flat` squeezes it along one direction."""
    line = smooth_line(points, count)
    places, radii = line[:, :3], np.maximum(line[:, 3], 1e-4)
    middle = places.mean(0)

    def measure(p):
        best = np.full(len(p), 1e3)
        for a, b, ra, rb in zip(places, places[1:], radii, radii[1:]):
            along = b - a
            share = clamp((p - a) @ along / max(along @ along, 1e-9))
            away = p - a - share[:, None] * along
            if flat is not None:
                away = away + np.outer(away @ flat[0], flat[0]) * (flat[1] - 1)
            best = np.minimum(best, length(away) - (ra + (rb - ra) * share))
        return best

    return Shape(measure, middle, length(places - middle).max() + radii.max())


def melt(a, b, soft):
    share = clamp(0.5 + 0.5 * (b - a) / soft)
    return b * (1 - share) + a * share - soft * share * (1 - share)


class Clay:
    """Shapes that are added and cut away one after the other."""

    def __init__(self, first):
        self.steps = [('add', first, 1e-3)]

    def add(self, shape, soft=0.08):
        self.steps.append(('add', shape, soft))
        return self

    def cut(self, shape, soft=0.04):
        self.steps.append(('cut', shape, soft))
        return self

    def __call__(self, p):
        p = np.asarray(p, float).reshape(-1, 3)
        whole = self.steps[0][1](p)
        for kind, shape, soft in self.steps[1:]:
            near = length(p - shape.at) < shape.reach + soft + 0.12
            if not near.any():
                continue
            here = whole[near]
            there = shape(p[near])
            whole[near] = melt(here, there, soft) if kind == 'add' else -melt(-here, there, soft)
        return whole

    def normal(self, p, step=2e-3):
        way = np.stack([self(p + shift) - self(p - shift) for shift in np.eye(3) * step], 1)
        return way / np.maximum(length(way), 1e-9)[:, None]

    def front(self, x, z, out=0.0):
        """The skin in front of `(x, z)`, seen from the camera, `out` above it."""
        x, z = np.broadcast_arrays(np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(z, float)))
        p = np.stack([x, np.full(x.shape, -1.9), z], 1)
        for _ in range(60):
            p[:, 1] += np.clip(self(p), -0.2, 0.2) * 0.85
            p[:, 1] = np.minimum(p[:, 1], 0.2)
        return p + self.normal(p) * out if np.any(out) else p

    def cast(self, low=(-1.6, -1.6, -1.75), high=(1.6, 1.35, 1.6), fine=None):
        """The surface as places and four-sided faces."""
        fine = max(fine or FINE, FINE * 0.45)
        low = np.asarray(low, float)
        blocks = np.ceil((np.asarray(high) - low) / (fine * BLOCK)).astype(int)
        size = blocks * BLOCK
        ticks = [low[k] + (np.arange(blocks[k]) + 0.5) * fine * BLOCK for k in range(3)]
        centres = np.stack(np.meshgrid(*ticks, indexing='ij'), -1).reshape(-1, 3)
        rough = self(centres)
        grid = np.repeat(np.repeat(np.repeat(rough.reshape(blocks), BLOCK, 0), BLOCK, 1), BLOCK, 2)
        near = np.argwhere((np.abs(rough) < fine * BLOCK * 1.7).reshape(blocks))
        inner = np.stack(np.meshgrid(*[np.arange(BLOCK)] * 3, indexing='ij'), -1).reshape(-1, 3)
        for part in np.array_split(near, max(1, len(near) // 6000)):
            cells = (part[:, None] * BLOCK + inner[None]).reshape(-1, 3)
            grid[cells[:, 0], cells[:, 1], cells[:, 2]] = self(low + (cells + 0.5) * fine)
        places, faces = nets(grid, size)
        places = low + (places + 0.5) * fine
        for _ in range(3):
            places -= self.normal(places) * np.clip(self(places), -fine, fine)[:, None]
        return places, faces


def nets(grid, size):
    """Surface nets: one point in every cell the surface goes through, and a face across every edge."""
    inside = grid < 0
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    slab = lambda c: tuple(slice(c[a], size[a] - 1 + c[a]) for a in range(3))
    count = sum(inside[slab(c)].astype(np.int8) for c in corners)
    cells = np.argwhere((count > 0) & (count < 8))
    number = np.full(size - 1, -1, np.int64)
    number[tuple(cells.T)] = np.arange(len(cells))
    total, hits = np.zeros((len(cells), 3)), np.zeros(len(cells))
    for a in corners:
        for axis in range(3):
            if a[axis]:
                continue
            b = tuple(a[k] + (k == axis) for k in range(3))
            va, vb = [grid[tuple((cells + c).T)] for c in (a, b)]
            cross = (va < 0) != (vb < 0)
            share = np.where(cross, va / np.where(cross, va - vb, 1), 0)
            spot = np.asarray(a, float) + share[:, None] * np.eye(3)[axis]
            total += spot * cross[:, None]
            hits += cross
    places = cells + total / hits[:, None]
    faces = []
    for axis in range(3):
        u, v = [(1, 2), (2, 0), (0, 1)][axis]
        ahead = np.eye(3, dtype=int)
        a = inside[tuple(slice(0, size[k] - (k == axis)) for k in range(3))]
        b = inside[tuple(slice(int(k == axis), size[k]) for k in range(3))]
        for is_out in (False, True):
            edge = np.argwhere(~a & b if is_out else a & ~b)
            edge = edge[(edge[:, u] > 0) & (edge[:, v] > 0) & (edge[:, u] < size[u] - 1) & (edge[:, v] < size[v] - 1)]
            ring = [edge - ahead[u] - ahead[v], edge - ahead[v], edge, edge - ahead[u]]
            quad = np.stack([number[tuple(c.T)] for c in ring], 1)
            faces.append(quad[:, ::-1] if is_out else quad)
    return places, np.vstack(faces)


def to_mesh(name, places, faces, look, paint=None):
    """Hands points and faces of one size to Blender. `paint` is a colour, and how much it shines, per point."""
    mesh = bpy.data.meshes.new(name)
    sides = faces.shape[1]
    mesh.vertices.add(len(places))
    mesh.vertices.foreach_set('co', places.astype(np.float32).ravel())
    mesh.loops.add(faces.size)
    mesh.loops.foreach_set('vertex_index', faces.astype(np.int32).ravel())
    mesh.polygons.add(len(faces))
    mesh.polygons.foreach_set('loop_start', np.arange(0, faces.size, sides, dtype=np.int32))
    mesh.polygons.foreach_set('loop_total', np.full(len(faces), sides, np.int32))
    mesh.polygons.foreach_set('use_smooth', np.ones(len(faces), bool))
    if paint is not None:
        layer = mesh.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
        layer.data.foreach_set('color', paint.astype(np.float32).ravel())
    mesh.update(calc_edges=True)
    mesh.materials.append(look)
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(thing)
    return thing


def model(name, clay, look, fine=None, box=None):
    """A shape on its own in one colour."""
    if box is None:
        lows = [s.at - s.reach - 0.1 for kind, s, _ in clay.steps if kind == 'add']
        highs = [s.at + s.reach + 0.1 for kind, s, _ in clay.steps if kind == 'add']
        box = (np.min(lows, 0), np.max(highs, 0))
    return to_mesh(name, *clay.cast(*box, fine=fine), look)
