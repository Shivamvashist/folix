"""Three that are louder: a bubble about to burst, music, and a tongue."""

import math

import numpy as np

from face import Head, brow, lashes
from groom import clump, comb, lock, roots, strands, unit
from jewels import silver
from looks import ball, colour, hoop, material, painted, wire
from roster import avatar
from sculpt import Clay, bell, ease, ellipsoid, length, model, to_mesh, tube, turned
from teeth import row


def pull(target):
    """Hair combed flat towards a place."""
    return lambda p, n, t: unit(target(p) - p)


@avatar
def bubblegum():
    rng = np.random.default_rng(9)
    head = Head({
        'skin': '#84472a', 'blush': '#8e2418', 'deep': '#2c0b07', 'warmth': 0.8, 'rough': 0.34,
        'skull': [((0, 0.06, 0.2), (0.96, 0.93, 0.96)), ((0, -0.12, -0.32), (0.88, 0.78, 0.58), 0.3), ((0.42, -0.44, -0.36), 0.35, 0.25), ((0, -0.54, -0.78), (0.24, 0.2, 0.15), 0.22)],
        'eye': {'x': 0.42, 'z': -0.02, 'r': 0.32, 'up': 0.26, 'low': 0.58, 'tilt': 0.09, 'line': 0.06, 'square': 2.6, 'crease': 0.15, 'deep': 0.68, 'iris': '#3a1d10', 'liner': '#0a0505', 'line_wide': 0.12, 'right': {'up': 0.4}},
        'nose': {'z': -0.36, 'wide': 1.2, 'size': 0.92, 'out': 0.09, 'top': 0.05, 'bridge': 0.075, 'up': 0.12},
        'lips': {'z': -0.64, 'wide': 0.13, 'full': 0.085, 'gap': 0.05, 'left': 0.0, 'right': 0.0, 'bow': 0.2, 'out': 0.08, 'tint': '#8a1c3a', 'share': 0.9, 'gloss': 0.95},
        'ears': {'x': 0.93, 'z': -0.16, 'size': 0.92, 'flare': 0.45},
        'white': '#f6f1ec',
    })
    for side in (-1, 1):
        r, at = head.lid(side)['r'], head.eyes[side]

        def shadow(p, at=at, r=r, side=side):
            q = (p - at) / r
            _, up = q[:, 0], q[:, 2]
            edge = head.edges(side, np.clip(q[:, 0] * side / 0.97, -1, 1))[0]
            return ease(up, edge - 0.05, edge + 0.05) * (1 - ease(up, 0.62, 1.02)) * (1 - ease(-q[:, 0] * side, 0.62, 0.98)) * (1 - ease(q[:, 0] * side, 0.95, 1.25)) * (q[:, 1] < 0) * 0.85

        head.flush(shadow, 0, 0, '#0a7f8c')
    line = lambda p: 0.72 - 0.75 * ease(np.abs(p[:, 0]), 0.3, 0.92) - 0.2 * ease(p[:, 1], -0.2, 0.2)
    head.flush(lambda p: ease(p[:, 2] - line(p), -0.03, 0.05) * 0.95, 0, 0, '#0d0605')
    head.mesh = head.finish()
    hair = material('hair', '#0f0706', rough=0.42, spec=0.45)
    puffs = {side: np.array([side * 0.86, 0.16, 1.0]) for side in (-1, 1)}
    foot, normals = roots(head, 15000, lambda p: ease(p[:, 2] - line(p), -0.02, 0.04), rng)
    target = np.where(foot[:, :1] < 0, puffs[-1], puffs[1])
    flat = comb(head, foot, normals, lambda p, n, t: unit(target - p), np.minimum(0.5, length(target - foot) * 0.7), rng, lift=0.12, steps=8, skin=head.clay, stay=0.016)
    strands('flat', clump(flat, 60, 0.5, rng, 0.004), 0.0062, hair, sides=4)
    for side, at in puffs.items():
        count = 7500
        way = unit(rng.normal(0, 1, (count, 3)))
        t = np.linspace(0, 1, 26)[None, :, None]
        across = unit(np.cross(way, rng.normal(0, 1, (count, 3))))[:, None]
        along = np.cross(way, across[:, 0])[:, None]
        swing = rng.uniform(0, math.tau, count)[:, None, None] + t * rng.uniform(3.2, 5.0, count)[:, None, None] * math.tau
        coil = (across * np.cos(swing) + along * np.sin(swing)) * 0.034 * np.minimum(1, t * 4)
        reach = rng.uniform(0.4, 0.52, count)[:, None, None]
        strands('puff', at + way[:, None] * (0.03 + reach * t) + coil, 0.0068, hair, sides=4, tip=0.5)
        band = unit(at - np.array([0, 0.05, 0.3]))
        side_way = unit(np.cross(band, [0, 1.0, 0.2]))
        up = np.cross(side_way, band)
        ring = [at - band * 0.3 + (side_way * math.cos(a) + up * math.sin(a)) * 0.2 for a in np.arange(20) / 20 * math.tau]
        wire(ring, 0.055, material('band', '#ffb400', rough=0.3, coat=0.6), is_round=True)
    lash = material('lash', '#080404', rough=0.4)
    for side in (-1, 1):
        lashes(head, side, lash, count=12, reach=0.17, thick=0.011)
        lift = 0.13 if side > 0 else 0
        brow(head, side, [(0.17, 0.38 + lift * 0.3, 0.07), (0.38, 0.47 + lift, 0.1), (0.62, 0.52 + lift, 0.08), (0.84, 0.42 + lift, 0.012)], hair, rng, count=1300, thick=0.0048, reach=0.12)
    gum = material('gum', '#ff4f9a', rough=0.1, coat=1, soft=0.7)
    mouth = head.clay.front(0, -0.64)[0]
    bubble = Clay(ellipsoid(mouth + [0.0, -0.44, 0.01], (0.4, 0.4, 0.385)))
    bubble.add(tube([(0, mouth[1] + 0.08, -0.64, 0.085), (0, mouth[1] - 0.12, -0.64, 0.1)], 4), 0.07)
    model('bubble', bubble, gum)
    gold = silver('gold', '#f0b84a', 0.1)
    for side in (-1, 1):
        at = head.ear_at[side](0.12, 0.06, -0.38)
        hoop(gold, at + np.array([side * 0.03, 0, -0.2]), 0.22, 0.024, turn=0.35 * side, tall=1.05)


def buzz(head, look, rng, line, count=26000, reach=0.05, thick=0.0042):
    foot, normals = roots(head, count, lambda p: ease(p[:, 2] - line(p), -0.03, 0.05), rng)
    ahead = lambda p, n, t: np.stack([p[:, 0] * 0.4, np.full(len(p), -0.8), np.full(len(p), 0.1)], 1)
    strands('buzz', comb(head, foot, normals, ahead, reach * rng.uniform(0.7, 1.3, count), rng, lift=1.4, steps=4, skin=head.clay), thick, look, sides=3)


@avatar
def headphones():
    rng = np.random.default_rng(31)
    head = Head({
        'skin': '#f0b195', 'blush': '#d64032', 'warmth': 1.1, 'rough': 0.36,
        'skull': [((0, 0.05, 0.24), (0.95, 0.93, 0.98)), ((0, -0.1, -0.36), (0.86, 0.78, 0.64), 0.3), ((0.42, -0.46, -0.28), (0.36, 0.3, 0.32), 0.2), ((0, -0.56, -0.88), (0.26, 0.22, 0.16), 0.22)],
        'eye': {'x': 0.4, 'z': -0.01, 'r': 0.285, 'up': 0.14, 'low': 0.5, 'line': 0.1, 'tilt': 0.05, 'square': 3, 'crease': 0.16, 'lid': 1.11, 'deep': 0.7, 'iris': '#3d8a55', 'left': {'up': 0.02}},
        'nose': {'z': -0.33, 'wide': 1.1, 'size': 0.98, 'out': 0.12, 'top': 0.08, 'bridge': 0.085, 'up': 0.18},
        'grin': {'z': -0.6, 'wide': 0.34, 'lift': 0.1, 'open': 0.17, 'skew': 0.055, 'lip': 0.042, 'bend': 1.8, 'round': 2.4, 'cheek': 1.0, 'tint': '#c2483f', 'back': -0.4},
        'ears': {'x': 0.9, 'z': -0.12, 'size': 0.9, 'flare': 0.45},
        'lid_warmth': 0.5,
    })
    spots = np.stack([rng.normal(0, 0.36, 90), rng.normal(-0.24, 0.1, 90)], 1)
    spots = head.clay.front(spots[:, 0], spots[:, 1])
    sizes = rng.uniform(0.009, 0.02, 90)

    def freckles(p):
        share = np.zeros(len(p))
        for at, size in zip(spots, sizes):
            share = np.maximum(share, (1 - ease(length(p - at), size * 0.6, size * 1.3)) * 0.55)
        return share

    head.flush(freckles, 0, 0, '#8a3a1c')
    head.mesh = head.finish()
    model('teeth', row(head, (0.08, 0.09, 0.095, 0.115, 0.016, 0.115, 0.095, 0.09, 0.08), (0.13, 0.14, 0.145, 0.16, 0.02, 0.16, 0.145, 0.14, 0.13), back=0.05)[0], material('teeth', '#f8f2ea', rough=0.15, coat=0.8, soft=0.15))
    hair = material('bleached', '#e8cf8e', rough=0.45, spec=0.45)
    line = lambda p: 0.7 - 0.62 * ease(np.abs(p[:, 0]), 0.42, 0.86) - 0.4 * ease(p[:, 1], -0.2, 0.3)
    # Two stripes shaved over the left temple.
    stripe = lambda p: (np.abs(p[:, 2] - 0.42 - 0.55 * (p[:, 0] + 0.8)) < 0.018) | (np.abs(p[:, 2] - 0.51 - 0.55 * (p[:, 0] + 0.8)) < 0.018)
    foot, normals = roots(head, 32000, lambda p: ease(p[:, 2] - line(p), -0.03, 0.05) * ~(stripe(p) & (p[:, 0] < -0.45)), rng)
    ahead = lambda p, n, t: np.stack([p[:, 0] * 0.4, np.full(len(p), -0.8), np.full(len(p), 0.1)], 1)
    strands('buzz', comb(head, foot, normals, ahead, 0.06 * rng.uniform(0.7, 1.3, len(foot)), rng, lift=1.4, steps=4, skin=head.clay), 0.0044, hair, sides=3)
    dark = material('brow', '#8a5a2c', rough=0.5)
    for side in (-1, 1):
        lift = 0.1 if side > 0 else -0.02
        brow(head, side, [(0.15, 0.33 + lift * 0.3, 0.09), (0.34, 0.38 + lift, 0.11), (0.58, 0.41 + lift, 0.09), (0.78, 0.33 + lift, 0.015)], dark, rng, count=1400, thick=0.0048, reach=0.13)
    steel = silver()
    tip = head.tip
    hoop(steel, tip + [0, -0.03, -0.12], 0.062, 0.014, turn=0, tall=1.05)
    for end in (-1, 1):
        ball(steel, tip + [end * 0.03, -0.05, -0.178], 0.02, detail=3)
    cans(steel)


def cans(steel):
    """Big headphones: a padded band over the crown and two soft cups."""
    shell = material('shell', '#f2ede2', rough=0.22, coat=0.8)
    accent = material('accent', '#ff4a1c', rough=0.3, coat=0.6)
    leather = material('pad', '#17151a', rough=0.45, bump=0.18, grain=60, spec=0.4)
    arc = [(math.sin(a) * 1.13, 0.06, 0.12 + math.cos(a) * 1.2, 0.075) for a in np.linspace(-1.5, 1.5, 17)]
    model('band', Clay(tube(arc, 60, flat=(np.array([0, 1.0, 0]), 0.5))), shell)
    inside = [(math.sin(a) * 1.06, 0.06, 0.12 + math.cos(a) * 1.13, 0.06) for a in np.linspace(-0.95, 0.95, 13)]
    model('cushion', Clay(tube(inside, 50, flat=(np.array([0, 1.0, 0]), 0.42))), leather)
    for side in (-1, 1):
        frame = turned(z=side * 0.22, y=side * 0.05)
        at = np.array([side * 1.03, 0.0, -0.08])
        disc = lambda out, size, thick: ellipsoid(at + frame @ np.array([side * out, 0, 0]), (thick, size, size * 1.14), frame)
        model('pad', Clay(disc(0.0, 0.37, 0.13)), leather)
        cup = Clay(disc(0.1, 0.36, 0.1))
        cup.add(disc(0.17, 0.3, 0.1), 0.05)
        model('cup', cup, shell)
        ring = Clay(disc(0.235, 0.23, 0.05))
        ring.cut(disc(0.29, 0.17, 0.05), 0.02)
        model('ring', ring, accent)
        model('cap', Clay(disc(0.235, 0.13, 0.05)), steel)
        wire([at + [side * 0.14, 0.05, 0.36], at + [side * 0.12, 0.06, 0.52], at + [side * 0.05, 0.06, 0.68]], 0.03, steel)


@avatar
def wink():
    rng = np.random.default_rng(44)
    head = Head({
        'skin': '#d98c66', 'blush': '#d0342a', 'warmth': 1.25, 'rough': 0.35,
        'skull': [((0, 0.06, 0.22), (0.96, 0.93, 0.98)), ((0, -0.12, -0.34), (0.9, 0.8, 0.62), 0.3), ((0.45, -0.44, -0.36), 0.36, 0.25), ((0, -0.54, -0.86), (0.24, 0.2, 0.15), 0.24)],
        'eye': {'x': 0.42, 'z': -0.01, 'r': 0.32, 'up': 0.62, 'low': 0.6, 'tilt': 0.06, 'square': 2.2, 'crease': 0.16, 'deep': 0.68, 'iris': '#5a34a8', 'left': {'shut': True, 'deep': 0.8, 'lid': 1.08}},
        'nose': {'z': -0.35, 'wide': 0.98, 'size': 0.88, 'out': 0.09, 'top': 0.06, 'bridge': 0.072, 'up': 0.2},
        'grin': {'z': -0.56, 'wide': 0.44, 'lift': 0.16, 'open': 0.34, 'skew': -0.03, 'lip': 0.042, 'bend': 1.8, 'round': 2.4, 'cheek': 1.05, 'tint': '#c02c4a', 'share': 0.8, 'back': -0.35},
        'ears': {'x': 0.93, 'z': -0.16, 'size': 0.9, 'flare': 0.45},
    })
    # The shut eye: a crease that curves upwards, squeezed at its corner.
    at, r = head.eyes[-1], 0.32
    u = np.linspace(-1, 1, 13)
    z = at[2] - 0.12 + 0.17 * (1 - u**2)
    fold = head.clay.front(at[0] - u * r * 0.95, z)
    head.clay.cut(tube(np.concatenate([fold, (0.012 + 0.01 * (1 - u**2))[:, None]], 1), 30), 0.04)
    for lift in (0.05, -0.04):
        line = head.clay.front(np.array([-0.74, -0.8, -0.86]), np.array([-0.12, -0.12 + lift, -0.12 + lift * 2.4]))
        head.clay.cut(tube(np.concatenate([line, [[0.005], [0.007], [0.002]]], 1), 8), 0.03)
    head.flush(lambda p: np.exp(-((tube(np.concatenate([fold, np.full((13, 1), 0.004)], 1), 30)(p)) / 0.022) ** 2) * 0.9, 0, 0, '#1c0a08')
    for side in (-1, 1):
        head.flush(head.clay.front(side * 0.56, -0.36)[0], 0.2, 0.45, '#e0303c')
    line = lambda p: 0.74 - 0.72 * ease(np.abs(p[:, 0]), 0.32, 0.92) - 0.2 * ease(p[:, 1], -0.2, 0.2)
    head.flush(lambda p: ease(p[:, 2] - line(p), -0.02, 0.05) * 0.9, 0, 0, '#6b3a9c')
    head.mesh = head.finish()

    hair = material('lilac', '#a66be0', rough=0.36, spec=0.5)
    buns = {side: np.array([side * 0.62, 0.12, 1.16]) for side in (-1, 1)}
    foot, normals = roots(head, 24000, lambda p: ease(p[:, 2] - line(p), -0.01, 0.04) * (np.abs(p[:, 0]) > 0.012), rng)
    target = np.where(foot[:, :1] < 0, buns[-1], buns[1])
    flat = comb(head, foot, normals, lambda p, n, t: unit(target - p), np.minimum(0.62, length(target - foot) * 0.85), rng, lift=0.22, steps=10, skin=head.clay, stay=0.024)
    strands('flat', clump(flat, 110, 0.55, rng, 0.004), 0.0062, hair, sides=4)
    for side, middle in buns.items():
        # Rope after rope, wound around itself.
        for layer, (size, tall) in enumerate(((0.27, -0.1), (0.29, 0.0), (0.24, 0.12), (0.14, 0.2))):
            ring = []
            for a in np.linspace(0, math.tau * 1.12, 22):
                tip = np.array([math.cos(a) * size, math.sin(a) * size, tall + 0.03 * math.sin(a * 2 + layer)])
                ring.append((*(middle + turned(y=side * 0.35) @ tip), 0.105 if layer < 3 else 0.09))
            lock(ring, 900, 0.0062, hair, rng, steps=60, twist=1.6, fray=0.03, name='bun')
        ball(hair, middle, (0.26, 0.26, 0.2), detail=4)
        # A loose strand before the ear.
        lock([(side * 0.66, -0.62, 0.42, 0.05), (side * 0.86, -0.62, 0.1, 0.055), (side * 0.9, -0.6, -0.3, 0.045), (side * 0.78, -0.66, -0.66, 0.03), (side * 0.86, -0.68, -0.86, 0.008)], 700, 0.0058, hair, rng, twist=0.4)
    lash = material('lash', '#0a0506', rough=0.4)
    lashes(head, 1, lash, count=13, reach=0.17, thick=0.011)
    low = head.clay.front(fold[::-1][1:-1, 0], fold[::-1][1:-1, 2])
    grown, share = [], np.linspace(1, 0, 11)
    for t in np.linspace(0, 1, 7):
        way = np.stack([-0.2 - 0.8 * share, np.full(11, -0.7), np.full(11, -0.55 + t * 0.7)], 1)
        grown.append(low + unit(way) * 0.13 * t)
    strands('lash', np.stack(grown, 1), 0.011, lash, sides=6, tip=0.05, belly=0.1)
    dark = material('brow', '#5a2f86', rough=0.5)
    brow(head, 1, [(0.16, 0.45, 0.07), (0.38, 0.58, 0.1), (0.62, 0.6, 0.08), (0.84, 0.48, 0.012)], dark, rng, count=1300, thick=0.0048, reach=0.12)
    brow(head, -1, [(0.15, 0.3, 0.08), (0.36, 0.33, 0.1), (0.62, 0.35, 0.08), (0.84, 0.26, 0.012)], dark, rng, count=1300, thick=0.0048, reach=0.12)

    model('teeth', row(head, (0.09, 0.1, 0.105, 0.125, 0.125, 0.105, 0.1, 0.09), 0.13, back=0.05)[0], material('teeth', '#f8f2ea', rough=0.15, coat=0.8, soft=0.15))
    seat = head.grin_seat(0.0)
    tongue = Clay(tube([(0.03, seat + 0.25, -0.8, 0.2), (0.035, seat + 0.0, -0.81, 0.215), (0.045, seat - 0.1, -0.89, 0.21), (0.05, seat - 0.12, -0.98, 0.165)], 18, flat=(np.array([0, 0.8, 0.6]), 2.4)))
    middle = tongue.front(np.linspace(0.03, 0.05, 6), np.linspace(-0.68, -1.0, 6))
    tongue.cut(tube(np.concatenate([middle, [[0.01], [0.016], [0.018], [0.016], [0.012], [0.004]]], 1), 14), 0.05)
    model('tongue', tongue, material('tongue', '#e0405a', rough=0.16, coat=0.9, soft=0.4, bump=0.12, grain=110))
    steel = silver()
    ball(steel, middle[3], 0.034, detail=4)
    for side in (-1, 1):
        for a, b, size in ((0.12, -0.36, 0.08), (0.23, -0.28, 0.06)):
            hoop(steel, head.ear_at[side](a, 0.05, b), size, 0.014, turn=0.7 * side, tall=1.1)
    # A star stuck on the cheek.
    at = head.clay.front(0.62, -0.3)[0]
    normal = head.clay.normal(at[None])[0]
    across = unit(np.cross([0, 0, 1.0], normal))
    up = np.cross(normal, across)
    star = []
    for k in range(10):
        reach = 0.085 if k % 2 == 0 else 0.04
        a = k / 10 * math.tau + math.pi / 2
        star.append(at + (across * math.cos(a) + up * math.sin(a)) * reach + normal * 0.012)
    middle = at + normal * 0.03
    places = np.array([middle, *star])
    faces = np.array([(0, 1 + k, 1 + (k + 1) % 10, 0) for k in range(10)])
    to_star(places, faces)


def to_star(places, faces):
    import bpy

    mesh = bpy.data.meshes.new('star')
    mesh.from_pydata([tuple(p) for p in places], [], [tuple(int(i) for i in f[:3]) for f in faces])
    mesh.materials.append(material('star', '#ffcf33', rough=0.2, metal=0.6, coat=0.8))
    thing = bpy.data.objects.new('star', mesh)
    bpy.context.collection.objects.link(thing)


wink.lean = 6
bubblegum.lean = -3
