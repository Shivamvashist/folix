"""Grillz: a cap worn backwards, dark glasses, and a laugh full of stones."""

import math

import numpy as np

from face import Head, brow
from groom import clump, comb, roots, strands
from jewels import plate_shape, silver, tinted
from looks import ball, colour, hoop, material, painted, wire
from roster import avatar
from sculpt import Clay, bell, ease, ellipsoid, model, to_mesh, tube, turned
from teeth import gum_look, gums, row, stones

SPEC = {
    'skin': '#eaa88c', 'blush': '#cc2f22', 'warmth': 1.1, 'rough': 0.36,
    'skull': [((0, 0.06, 0.3), (0.96, 0.92, 0.96)), ((0, -0.08, -0.46), (1.06, 0.86, 0.82), 0.3), ((0.5, -0.4, -0.35), 0.38, 0.25), ((0, -0.56, -1.12), (0.42, 0.32, 0.22), 0.25)],
    'eye': {'x': 0.42, 'z': 0.08, 'r': 0.25, 'up': 0.3, 'low': 0.4, 'tilt': -0.05, 'deep': 0.7, 'iris': '#5a3a20', 'is_baked': True},
    'nose': {'z': -0.2, 'wide': 1.3, 'size': 1.15, 'out': 0.15, 'top': 0.12, 'bridge': 0.1, 'up': 0.25},
    'grin': {'z': -0.5, 'wide': 0.8, 'lift': 0.3, 'open': 0.62, 'lip': 0.05, 'bend': 1.8, 'round': 3, 'cheek': 1.15, 'share': 0.5},
    'ears': {'x': 0.98, 'z': -0.42, 'size': 1.08, 'flare': 0.35, 'lean': 0.25},
}
LENS = ((-0.36, 0.1), (-0.33, 0.22), (-0.1, 0.265), (0.16, 0.275), (0.37, 0.25), (0.4, 0.12), (0.33, -0.16), (0.2, -0.25), (-0.06, -0.26), (-0.25, -0.2), (-0.33, -0.04))


def cap(look, piping, studs):
    """Leather, the wrong way around: an arch over the forehead with a strap across it."""
    dome = Clay(ellipsoid((0, 0.12, 0.42), (1.09, 1.06, 1.0)))
    dome.cut(ellipsoid((0, -0.1, -0.75), (1.6, 1.2, 1.12), turned(x=0.2)), 0.04)
    dome.cut(ellipsoid((0, -1.02, 0.55), (0.56, 0.62, 0.62)), 0.04)
    dome.cut(ellipsoid((0, 0.12, 0.38), (1.02, 0.99, 0.95)), 0.02)
    # Panels meet in seams that run up to the middle.
    for angle in (-2.35, -1.2, 1.2, 2.35):
        line = [(math.sin(angle) * math.sin(t) * 1.1, 0.12 - math.cos(angle) * math.sin(t) * 1.07, 0.42 + math.cos(t) * 1.01, 0.008) for t in np.linspace(0.05, 1.5, 9)]
        dome.cut(tube(line, 26), 0.03)
    model('dome', dome, look, box=((-1.25, -1.1, -0.3), (1.25, 1.3, 1.55)))
    brim = Clay(ellipsoid((-0.5, 0.95, -0.3), (1.12, 0.62, 0.085), turned(x=0.85, y=0.32)))
    model('brim', brim, look, box=((-1.75, 0.1, -1.2), (0.8, 1.8, 0.7)))
    arch, normals = [], []
    for a in np.linspace(-0.35, math.pi + 0.35, 34):
        x, z = math.cos(a) * 0.61, 0.55 + math.sin(a) * 0.66
        q = max(0.02, 1 - (x / 1.09) ** 2 - ((z - 0.42) / 1.0) ** 2)
        arch.append((x, 0.12 - 1.06 * math.sqrt(q), z))
    wire(arch, 0.048, piping, sides=6)
    outer = []
    for a in np.linspace(-0.2, math.pi + 0.2, 27):
        x, z = math.cos(a) * 0.72, 0.55 + math.sin(a) * 0.765
        q = max(0.02, 1 - (x / 1.1) ** 2 - ((z - 0.42) / 1.01) ** 2)
        outer.append((x, 0.12 - 1.075 * math.sqrt(q), z))
    outer = np.array(outer)
    normals = (outer - [0, 0.12, 0.42]) / np.array([1.1, 1.07, 1.01]) ** 2
    normals /= np.linalg.norm(normals, axis=1)[:, None]
    stones('studs', outer, normals, 0.027, studs, np.random.default_rng(1), [colour('#e8e4dc')])
    return arch


def strap(head, look, metal):
    x = np.linspace(-0.66, 0.66, 13)
    z = 0.57 - 0.05 * (1 - (x / 0.66) ** 2)
    line = head.clay.front(x, z, 0.035)
    band = Clay(tube(np.concatenate([line, np.full((13, 1), 0.118)], 1), 40, flat=(np.array([0, 1.0, 0]), 2.6)))
    model('strap', band, look)
    for index in (2, 10):
        at = line[index] + [0, -0.062, 0]
        ball(metal, at + [0, -0.012, 0], (0.026, 0.02, 0.026), detail=3)
        for a in np.arange(7) / 7 * math.tau:
            ball(metal, at + [math.cos(a) * 0.056, 0, math.sin(a) * 0.056], (0.027, 0.018, 0.027), detail=3)


def shades(head, frame, glass, metal):
    eye = head.spec['eye']
    y = min(at[1] for at in head.eyes.values()) - 0.36
    for side in (-1, 1):
        at = np.array([side * (eye['x'] + 0.045), y, eye['z']])
        turn = turned(z=side * 0.2, y=side * -0.04) @ np.diag([side, 1, 1])
        inner, outer = np.array(LENS), np.array(LENS) * [1.18, 1.27] + [0.0, 0.012]
        model('frame', Clay(plate_shape(outer, [inner], 0.045, at, turn)), frame, fine=0.0095)
        model('lens', Clay(plate_shape(inner * 1.02, [], 0.012, at, turn, bend=0.05)), glass, fine=0.0095)
        hinge = at + turn @ np.array([0.47, 0.03, 0.2])
        ear = head.ear_at[side](0.0, -0.02, 0.36)
        wire([hinge, hinge + np.array([side * 0.04, 0.14, 0.0]), ear], [0.062, 0.058, 0.05], frame)
        ball(metal, at + turn @ np.array([0.42, -0.05, 0.2]), (0.03, 0.008, 0.012), detail=3)
    wire([(-0.12, y - 0.02, eye['z'] + 0.16), (0, y - 0.06, eye['z'] + 0.17), (0.12, y - 0.02, eye['z'] + 0.16)], 0.055, frame)


@avatar
def grillz():
    rng = np.random.default_rng(7)
    head = Head(SPEC)
    for side in (-1, 1):
        # The brow is pulled together over the nose.
        head.clay.add(ellipsoid(head.clay.front(side * 0.24, 0.4, -0.05)[0], (0.24, 0.1, 0.09), turned(y=side * -0.3)), 0.12)
        head.clay.cut(tube([(*head.clay.front(side * 0.055, 0.34)[0], 0.012), (*head.clay.front(side * 0.07, 0.5)[0], 0.006)], 5), 0.05)
    head.finish()

    gold = painted('stones', rough=0.1, soft=0, bump=0)
    gold.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1
    base = material('gold', '#c99a45', rough=0.22, metal=1)
    tints = [colour(c) for c in ('#fff6dc', '#f4e2ae', '#ffffff', '#d9b45e', '#8a6a2c', '#fff9ea')]
    for is_low, widths, tall in ((False, (0.15, 0.18, 0.19, 0.235, 0.235, 0.19, 0.18, 0.15), (0.18, 0.22, 0.24, 0.27, 0.27, 0.24, 0.22, 0.18)), (True, (0.14, 0.15, 0.15, 0.15, 0.15, 0.14), 0.2)):
        clay, spots = row(head, widths, tall, is_low, back=0.1 if is_low else 0.02, drop=0.045 if is_low else 0.0)
        model('teeth', clay, base)
        model('gum', gums(head, spots, is_low), gum_look())
        for at, turn, w, h, tooth in spots:
            across, up = [np.arange(-size / 2 + 0.017, size / 2 - 0.008, 0.0305) for size in (w, h)]
            a, c = [part.ravel() for part in np.meshgrid(across, up)]
            places = at + np.stack([a, np.full(len(a), -0.12), c], 1) @ turn.T
            for _ in range(20):
                places += tooth(places)[:, None] * turn[:, 1]
            places = places[np.abs(tooth(places)) < 0.004]
            stones('stones', places, np.tile(-turn[:, 1], (len(places), 1)), 0.0168, gold, rng, tints)
    ball(material('throat', '#160203', rough=1), (0, -0.1, -0.75), (0.7, 0.45, 0.42))
    tongue = Clay(ellipsoid((0, -0.42, -0.98), (0.3, 0.3, 0.15), turned(x=0.25)))
    tongue.cut(tube([(0, -0.77, -0.86, 0.01), (0, -0.42, -0.8, 0.012)], 6), 0.05)
    model('tongue', tongue, material('tongue', '#c23a3c', rough=0.22, coat=0.6, soft=0.2, bump=0.12, grain=90))

    leather = material('leather', '#080a0f', rough=0.55, spec=0.35, bump=0.22, grain=38)
    dark = material('piping', '#0a0b0f', rough=0.42, spec=0.4, bump=0.1)
    steel = silver()
    studs = painted('studs', rough=0.16, soft=0, bump=0)
    studs.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1
    cap(leather, dark, studs)
    strap(head, dark, silver('bead', '#e9dcc0'))
    shades(head, material('frame', '#0b0b0e', rough=0.2, coat=0.8), tinted('#e0a06c', '#6b3a22', eye_z=0.08), steel)

    hair = material('hair', '#4a1d14', rough=0.38, coat=0.15)
    for side in (-1, 1):
        brow(head, side, [(0.09, 0.42, 0.05), (0.2, 0.39, 0.09), (0.45, 0.44, 0.1), (0.72, 0.42, 0.06), (0.86, 0.36, 0.01)], hair, rng, count=900, reach=0.17, thick=0.0045)
    places, normals = roots(head, 1500, lambda p: bell(p[:, 0], 0.26) * ease(p[:, 2], 0.93, 1.0) * (p[:, 1] < -0.42), rng)
    flow = lambda p, n, t: n * 0.5 + np.stack([p[:, 0] * 2.2, np.full(len(p), -0.75 + t * 0.5), np.full(len(p), 0.5 + t * 0.9)], 1)
    tuft = comb(head, places, normals, flow, rng.uniform(0.2, 0.42, len(places)), rng, lift=0.9, steps=10, skin=head.clay)
    strands('tuft', clump(tuft, 70, 0.75, rng, 0.02), 0.0055, hair)
    for side in (-1, 1):
        place = head.ear_at[side]
        at = place(0.14, 0.07, -0.42)
        for k in range(4):
            hoop(steel, at + np.array([0, 0, -0.075 * k]), 0.046 if k else 0.05, 0.013, turn=(k % 2) * 1.35 + 0.2, tall=1.15)


grillz.lean = -11
