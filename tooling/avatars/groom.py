"""Hair that is combed: thousands of thin strands with roots on the skin, held together in clumps."""

import numpy as np

from sculpt import length, smooth_line, to_mesh

TAU = 2 * np.pi


def unit(v):
    return v / np.maximum(length(v), 1e-9)[..., None]


def roots(head, count, where, rng):
    """Places on the skin, as many as asked for, denser where `where(places)` is nearer to 1."""
    weight = np.clip(where(head.places), 0, 1) * head.is_bare_of_ears()
    chosen = rng.choice(len(weight), size=count, p=weight / weight.sum())
    jitter = rng.normal(0, 0.005, (count, 3))
    return head.places[chosen] + jitter, head.normals[chosen]


def comb(head, places, normals, flow, reach, rng, lift=0.35, steps=9, curl=0.0, turns=2.0, fall=0.0, stay=0.012, skin=None):
    """Grows a strand from every root. `flow(p, n, t)` is the way it is combed, `t` from root to tip."""
    count = len(places)
    reach = np.broadcast_to(reach, (count,))[:, None]
    line = [places]
    here = places.copy()
    begin = rng.uniform(0, TAU, count)
    for step in range(1, steps):
        t = step / (steps - 1)
        way = flow(here, normals, t)
        way = way - normals * (way * normals).sum(-1, keepdims=True) * max(0, 0.75 - t)
        way = unit(way) + normals * lift * (1 - t) ** 1.5
        way[:, 2] -= fall * t
        here = here + unit(way) * reach / (steps - 1)
        if skin is not None:
            away = skin(here)
            low = away < stay
            if low.any():
                here[low] += skin.normal(here[low]) * (stay - away[low])[:, None]
        line.append(here.copy())
    line = np.stack(line, 1)
    if curl:
        t = np.linspace(0, 1, steps)[None, :, None]
        side = unit(np.cross(unit(line[:, -1] - line[:, 0]), normals))[:, None]
        up = normals[:, None]
        swing = begin[:, None, None] + t * turns * TAU
        line = line + (side * np.cos(swing) + up * np.sin(swing)) * curl * np.sqrt(t)
    return line


def clump(line, size, hold, rng, fray=0.012):
    """Pulls strands together towards their neighbours, more towards the tips, like wet or waxed hair."""
    count, steps, _ = line.shape
    leaders = rng.choice(count, max(1, count // size), replace=False)
    nearest = np.empty(count, int)
    for part in np.array_split(np.arange(count), max(1, count // 2000)):
        nearest[part] = np.argmin(((line[part, None, 0] - line[None, leaders, 0]) ** 2).sum(-1), 1)
    t = np.linspace(0, 1, steps)[None, :, None]
    lead = line[leaders][nearest]
    own = (line - lead) * (1 - hold * t**0.7)
    return lead + own + rng.normal(0, fray, (count, 1, 3)) * t**2 + rng.normal(0, fray * 0.3, line.shape) * t


def strands(name, line, thick, look, sides=5, tip=0.12, belly=0.35):
    """Every strand as a thin tube that ends in a point."""
    count, steps, _ = line.shape
    along = np.empty_like(line)
    along[:, 1:-1] = line[:, 2:] - line[:, :-2]
    along[:, 0], along[:, -1] = line[:, 1] - line[:, 0], line[:, -1] - line[:, -2]
    along = unit(along)
    side = unit(np.cross(along, np.array([0.31, 0.17, 0.93])))
    up = np.cross(side, along)
    t = np.linspace(0, 1, steps)
    shape = np.where(t < belly, 0.75 + 0.25 * t / belly, 1 - (1 - tip) * np.maximum(0, (t - belly) / (1 - belly)) ** 1.8)
    radius = np.broadcast_to(np.asarray(thick, float).reshape(-1, 1), (count, steps)) * shape
    turn = np.arange(sides) / sides * TAU
    ring = side[:, :, None] * np.cos(turn)[None, None, :, None] + up[:, :, None] * np.sin(turn)[None, None, :, None]
    places = (line[:, :, None] + ring * radius[:, :, None, None]).reshape(-1, 3)
    base = np.arange(count)[:, None, None] * steps * sides
    row = np.arange(steps - 1)[None, :, None] * sides
    a = np.arange(sides)[None, None]
    b = (a + 1) % sides
    faces = np.stack([base + row + a, base + row + b, base + row + sides + b, base + row + sides + a], -1).reshape(-1, 4)
    return to_mesh(name, places, faces, look)


def lock(guide, count, thick, look, rng, steps=26, fray=0.06, twist=0.0, name='lock', sides=4):
    """A lock of combed hair along `(x, y, z, width)`: every strand keeps its own place in it."""
    line = smooth_line(guide, steps)
    along = np.gradient(line[:, :3], axis=0)
    along = unit(along)
    side = unit(np.cross(along, np.array([0.13, 0.94, 0.21])))
    up = np.cross(side, along)
    a, far = rng.uniform(0, TAU, count), np.sqrt(rng.uniform(0, 1, count))
    t = np.linspace(0, 1, steps)
    turn = a[:, None] + twist * t[None] * TAU + rng.normal(0, 0.12, count)[:, None] * t
    reach = far[:, None] * (1 + rng.normal(0, fray, (count, 1)) * t[None]) * line[None, :, 3]
    places = line[None, :, :3] + reach[..., None] * (np.cos(turn)[..., None] * side[None] + np.sin(turn)[..., None] * up[None])
    # Not all end at the same place.
    ends = rng.uniform(0.86, 1.0, count)
    at = t[None] * ends[:, None] * (steps - 1)
    i = np.minimum(at.astype(int), steps - 2)
    f = (at - i)[..., None]
    row = np.arange(count)[:, None]
    places = places[row, i] * (1 - f) + places[row, i + 1] * f
    return strands(name, places, thick, look, sides=sides, tip=0.25)
