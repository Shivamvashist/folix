"""Teeth that sit in an open mouth, and small stones set close together."""

import numpy as np

from looks import material
from sculpt import Clay, Shape, length, to_mesh, tube, turned


def rounded(at, size, turn, edge=0.03):
    """A box with soft edges, narrower at one end by `size[3]`."""
    half, slim = np.asarray(size[:3], float), size[3] if len(size) > 3 else 0.0

    def measure(p):
        q = (p - at) @ turn
        q[:, 0] = q[:, 0] / (1 + slim * q[:, 2] / half[2])
        d = np.abs(q) - half + edge
        return length(np.maximum(d, 0)) + np.minimum(d.max(1), 0) - edge

    return Shape(measure, at, length(half))


def row(head, widths, tall, is_low=False, back=0.1, x=0.0, drop=0.0, bend=0.55):
    """One row of teeth along an edge of a grin. Returns the clay and where every tooth is."""
    grin = head.spec['grin']
    wide = grin['wide']
    edges = np.concatenate([[0], np.cumsum(widths)])
    centres = (edges[:-1] + edges[1:]) / 2 - edges[-1] / 2 + x
    middle = head.grin_seat(0.0)
    spots, clay = [], None
    for index, (cx, w) in enumerate(zip(centres, widths)):
        up, low = head.smile(np.array(cx / wide))
        h = tall[index] if hasattr(tall, '__len__') else tall
        y = middle + back + bend * cx**2
        slope = 2 * bend * cx
        across = np.array([1, slope, 0]) / np.hypot(1, slope)
        turn = np.stack([across, np.array([-across[1], across[0], 0]), [0, 0, 1.0]], 1)
        rise = (head.smile(np.array((cx + 0.02) / wide))[1 if is_low else 0] - head.smile(np.array((cx - 0.02) / wide))[1 if is_low else 0]) / 0.04
        turn = turn @ turned(y=-np.arctan(np.clip(rise, -0.7, 0.7)) * 0.75)
        z = low + h * 0.4 + drop if is_low else up - h * 0.4 - drop
        at = np.array([cx, y, z])
        # A tooth that stands at an angle is seen narrower, so it is made wider.
        w = w * np.hypot(1, slope) * np.hypot(1, 0.6 * np.clip(rise, -0.7, 0.7))
        tooth = rounded(at, (w * 0.505, 0.055, h / 2, 0.06 if is_low else -0.05), turn, 0.03)
        spots.append((at, turn, w, h, tooth))
        if clay is None:
            clay = Clay(tooth)
        else:
            clay.add(tooth, 0.004)
    return clay, spots


def gums(head, spots, is_low=False, thick=0.055):
    side = -1 if is_low else 1
    line = [(*(at + [0, 0.03, side * h * 0.52]), thick) for at, _, _, h, _ in spots]
    return Clay(tube(line, 40))


def gum_look():
    return material('gum', '#a83a3a', rough=0.18, coat=0.8, soft=0.2)


def stones(name, places, normals, size, look, rng, tints):
    """Little domes in one mesh, each with a colour of its own out of `tints`."""
    rings, sides = 3, 8
    up = np.where(np.abs(normals[:, 2:]) < 0.9, [[0, 0, 1.0]], [[1.0, 0, 0]])
    across = np.cross(up, normals)
    across /= length(across)[:, None]
    along = np.cross(normals, across)
    size = np.broadcast_to(size, (len(places),))[:, None]
    points = [places + normals * size * 0.75]
    for ring in range(1, rings + 1):
        a = ring / rings * np.pi / 2
        for step in range(sides):
            t = step / sides * 2 * np.pi
            points.append(places + size * (normals * np.cos(a) * 0.75 + (across * np.cos(t) + along * np.sin(t)) * np.sin(a)))
    each = len(points)
    points = np.stack(points, 1).reshape(-1, 3)
    faces = []
    spot = lambda ring, step: 0 if ring == 0 else 1 + (ring - 1) * sides + step % sides
    for ring in range(rings):
        for step in range(sides):
            faces.append((spot(ring, step), spot(ring + 1, step), spot(ring + 1, step + 1), spot(ring, step + 1)))
    faces = (np.array(faces)[None] + np.arange(len(places))[:, None, None] * each).reshape(-1, 4)
    chosen = np.asarray(tints)[rng.integers(0, len(tints), len(places))]
    paint = np.concatenate([np.repeat(chosen, each, 0), np.zeros((len(points), 1))], 1)
    return to_mesh(name, points, faces, look, paint)
