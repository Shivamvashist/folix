"""Three with something to stroke: a turban, a beanie, and a moustache that knows it is one."""

import math

import numpy as np

from face import Head, brow
from groom import clump, comb, lock, roots, strands, unit
from jewels import on_skin, silver
from looks import ball, colour, hoop, material, painted, wire
from roster import avatar
from sculpt import Clay, bell, clamp, ease, ellipsoid, length, model, to_mesh, tube, turned
from teeth import gum_look, gums, row


def beard(head, look, rng, count=24000, length_at=0.34, top=-0.38, chin=0.5, curl=0.012, thick=0.0062, hold=0.8, size=150):
    """From the ears along the jaw, clear of the mouth, longest at the chin."""
    lips = head.spec.get('lips') or head.spec['grin']
    middle, wide = lips['z'], lips['wide']

    def where(p):
        cheek = top + 0.16 * ease(np.abs(p[:, 0]), 0.45, 0.85)
        side = ease(cheek - p[:, 2], -0.05, 0.08) * ease(-p[:, 1], -0.25, -0.05)
        burn = (np.abs(p[:, 0]) > 0.72) * (p[:, 1] < -0.02) * ease(0.2 - p[:, 2], -0.1, 0.1) * ease(p[:, 1], -0.5, -0.36)
        open_mouth = length((p[:, [0, 2]] - [0, middle - 0.02]) / [wide * 1.25, 0.15]) < 1
        # The moustache needs bare skin to lie on, or it drowns.
        above = length((p[:, [0, 2]] - [0, middle + 0.13]) / [wide * 1.35, 0.13]) < 1
        return np.maximum(side, burn) * ~open_mouth * ~above

    foot, normals = roots(head, count, where, rng)
    reach = length_at * (0.35 + chin * bell(foot[:, 0], 0.42) * ease(-foot[:, 2], 0.55, 0.9) + 0.5 * ease(-foot[:, 2], 0.35, 0.8))
    reach = reach * rng.uniform(0.8, 1.15, count)

    def flow(p, n, t):
        return np.stack([p[:, 0] * (0.5 - 0.5 * t), np.full(len(p), -0.22 - 0.1 * t), np.full(len(p), -1.0)], 1)

    line = comb(head, foot, normals, flow, reach, rng, lift=0.75, steps=11, curl=curl, turns=1.6, skin=head.clay, stay=0.015)
    head_shadow(where, head)
    return strands('beard', clump(line, size, hold, rng, 0.02), thick, look, sides=4)


def head_shadow(where, head):
    """Below a beard the skin is dark, or it would shine through."""
    layer = head.mesh.data.color_attributes['paint']
    data = np.empty(len(head.places) * 4, np.float32)
    layer.data.foreach_get('color', data)
    data = data.reshape(-1, 4)
    share = where(head.places)[:, None] * 0.8
    data[:, :3] = data[:, :3] * (1 - share) + colour(head.spec['hair']) * share
    layer.data.foreach_set('color', data.ravel())


def whiskers(head, look, rng, curl=0.16, wide=0.4, z=-0.47, full=0.07, count=1500, thick=0.0055, out=0.0):
    """A moustache in two locks that end in a curl."""
    for side in (-1, 1):
        x = np.array([0.012, 0.1, 0.22, 0.34]) * wide / 0.34
        height = z + np.array([0.02, 0.015, -0.03, -0.05])
        seat = head.clay.front(x * side, height)[:, 1] - np.array([0.03, 0.055, 0.05, 0.05]) - out
        guide = [(side * a, y, h, full * k) for a, y, h, k in zip(x, seat, height, (0.75, 1.0, 0.85, 0.55))]
        ax, ay, az = guide[-1][:3]
        for turn, far, k in ((-0.35, 1.0, 0.36), (0.55, 1.05, 0.26), (1.5, 0.95, 0.18), (2.6, 0.7, 0.11), (3.7, 0.45, 0.05)):
            guide.append((ax + side * curl * (0.75 + far * math.cos(turn - 0.9)), ay - 0.01 - out, az + curl * (0.55 + far * math.sin(turn - 0.9)), full * k))
        lock(guide, count, thick, look, rng, steps=34, fray=0.1)


def scalp(theta, phi, out=0.0, size=(0.96, 0.95, 1.06), at=(0, 0.05, 0.2)):
    way = np.array([math.sin(theta) * math.sin(phi), -math.sin(theta) * math.cos(phi), math.cos(theta)])
    return np.array(at) + way * np.array(size) + way * out


def wrap_turban(look):
    """Two sides of one long cloth that cross in a point above the brow, each length over the one below."""
    cloth = Clay(ellipsoid((0, 0.1, 0.42), (1.0, 1.0, 0.98)))
    cloth.cut(ellipsoid((0, -0.2, -0.62), (1.6, 1.3, 1.17), turned(x=0.26)), 0.03)
    cloth.add(ellipsoid((0, 0.02, 1.22), (0.52, 0.5, 0.2)), 0.05)
    for band in range(8):
        for side in (1, -1):
            points = []
            for step in range(15):
                at = step / 14
                phi = side * (at * math.pi - 0.2 * (1 - at))
                theta = (0.93 - band * 0.12) + (0.4 + band * 0.045) * math.sin(at * math.pi * 0.5) ** 1.3
                out = 0.03 + 0.05 * math.sin(math.pi * min(1, (band + 0.8) / 4.5)) + 0.018 * band + (0.02 if side > 0 else 0)
                points.append((*scalp(theta, phi, out), 0.105 * (0.72 + 0.28 * math.sin(math.pi * min(1, at * 1.5 + 0.25)))))
            cloth.add(tube(points, 30), 0.006)
    places, faces = cloth.cast(low=(-1.5, -1.5, -0.6), high=(1.5, 1.5, 1.7))
    normals = cloth.normal(places)
    # Fine creases along the wraps, pulled together towards the front.
    around = np.arctan2(places[:, 0], -places[:, 1])
    rise = places[:, 2] - 0.32 * np.abs(around)
    crease = 0.6 * np.sin(rise * 58 + 1.6 * np.sin(around * 3.1)) + 0.4 * np.sin(rise * 97 + 2.2 * np.sin(around * 2.3 + 1))
    places = places + normals * (crease * 0.0095 * (0.35 + 0.65 * bell(around, 0.9)))[:, None]
    return to_mesh('turban', places, faces, look)


@avatar
def turban():
    rng = np.random.default_rng(12)
    head = Head({
        'skin': '#bd7a52', 'blush': '#a5341f', 'deep': '#4f170e', 'warmth': 0.85, 'hair': '#0f0a08',
        'skull': [((0, 0.05, 0.2), (0.96, 0.93, 0.98)), ((0, -0.1, -0.36), (0.88, 0.78, 0.62), 0.3), ((0.44, -0.46, -0.28), (0.36, 0.3, 0.32), 0.2), ((0, -0.5, -0.86), (0.28, 0.24, 0.18), 0.25)],
        'eye': {'x': 0.39, 'z': -0.02, 'r': 0.255, 'up': 0.42, 'low': 0.3, 'line': -0.02, 'tilt': -0.04, 'square': 2.0, 'crease': 0.24, 'lid': 1.1, 'deep': 0.7, 'iris': '#4a2a16'},
        'nose': {'z': -0.32, 'wide': 1.25, 'size': 1.12, 'out': 0.15, 'top': 0.1, 'bridge': 0.105},
        'grin': {'z': -0.62, 'wide': 0.33, 'lift': 0.11, 'open': 0.17, 'lip': 0.04, 'bend': 1.8, 'round': 2.4, 'cheek': 0.95, 'tint': '#8e3a30', 'back': -0.4},
        'ears': {'x': 0.9, 'z': -0.14, 'size': 0.9, 'flare': 0.5},
        'lid_warmth': 0.35,
    })
    for side in (-1, 1):
        # Lines at the corner of an eye that laughs often.
        for lift, reach in ((0.05, 0.13), (-0.01, 0.15), (-0.07, 0.12)):
            x = np.array([0.66, 0.66 + reach * 0.5, 0.66 + reach])
            line = head.clay.front(side * x, np.array([-0.02, -0.02 + lift * 0.8, -0.02 + lift * 2.2]))
            head.clay.cut(tube(np.concatenate([line, [[0.004], [0.006], [0.002]]], 1), 8), 0.03)
    head.covers.append(lambda p: 0.6 - p[:, 2] - 0.15 * np.abs(p[:, 0]))
    head.mesh = head.finish()
    enamel = material('teeth', '#f6efe6', rough=0.16, coat=0.7, soft=0.15)
    clay, spots = row(head, (0.075, 0.085, 0.09, 0.11, 0.11, 0.09, 0.085, 0.075), 0.15, back=0.05)
    model('teeth', clay, enamel)
    hair = material('beard', '#120c0a', rough=0.4, spec=0.42)
    beard(head, hair, rng, count=26000, length_at=0.42, chin=0.75, curl=0.014, top=-0.34)
    whiskers(head, material('moustache', '#2b1a12', rough=0.3, spec=0.6), rng, curl=0.14, wide=0.42, z=-0.49, full=0.085, count=2200, out=0.05)
    for side in (-1, 1):
        brow(head, side, [(0.13, 0.29, 0.09), (0.32, 0.36, 0.115), (0.56, 0.35, 0.09), (0.76, 0.24, 0.03)], hair, rng, count=1700, thick=0.0052, reach=0.15)
    wrap_turban(material('cloth', '#103a9c', rough=0.78, bump=0.18, grain=190, sheen=0.5, spec=0.3))
    gold = silver('gold', '#e8b04a', 0.14)
    at = np.array([0.0, -1.1, 0.86])
    ball(material('sapphire', '#0d1f8f', rough=0.03, coat=1), at, (0.075, 0.05, 0.095), detail=3)
    for a in np.arange(12) / 12 * math.tau:
        ball(gold, at + [math.cos(a) * 0.105, 0.012, math.sin(a) * 0.128], 0.026, detail=3)
    for k in range(3):
        ball(gold, at + [0, -0.01 * k - 0.02, -0.17 - 0.055 * k], 0.03 - k * 0.005, detail=3)
    head_ear = head.ear_at[1](0.13, 0.06, -0.33)
    ball(gold, head_ear, 0.036, detail=4)


def beanie_hat(look, fuzz, rng):
    """Knitted: ribs that meet at the crown, a turned-up edge, and loose fibres all over."""
    dome = Clay(ellipsoid((0, 0.1, 0.42), (1.06, 1.04, 1.06)))
    dome.add(ellipsoid((0.05, 0.22, 1.2), (0.52, 0.52, 0.34)), 0.25)
    dome.cut(ellipsoid((0, -0.2, -0.85), (1.7, 1.5, 1.4), turned(x=0.2)), 0.03)
    ring = []
    for a in np.arange(33) / 32 * math.tau:
        ring.append((math.sin(a) * 1.03, 0.09 - math.cos(a) * 1.0, 0.68 - 0.36 * (1 - math.cos(a)) / 2, 0.09))
    cuff = Clay(tube([(x, y, z, 0.075) for x, y, z, _ in ring], 90))
    for lift in (0.08, 0.16, 0.23):
        cuff.add(tube([(x * (1 - lift * 0.06), 0.09 + (y - 0.09) * (1 - lift * 0.06), z + lift, 0.078) for x, y, z, _ in ring], 90), 0.05)
    made = []
    for name, clay, ribs, deep in (('beanie', dome, 46, 0.02), ('cuff', cuff, 62, 0.03)):
        places, faces = clay.cast(low=(-1.4, -1.3, -0.1), high=(1.4, 1.5, 1.85))
        normals = clay.normal(places)
        around = np.arctan2(places[:, 0], -(places[:, 1] - 0.1))
        rib = np.abs(np.sin(around * ribs / 2))
        stitch = np.sin(places[:, 2] * 105 + 5 * rib)
        near = np.hypot(places[:, 0], places[:, 1] - 0.1)
        fade = ease(near, 0.05, 0.5)
        places = places + normals * ((rib**0.7 - 0.6) * deep * fade + stitch * 0.0045 * (0.4 + rib) * fade)[:, None]
        to_mesh(name, places, faces, look)
        made.append((places, normals))
    places, normals = np.concatenate([m[0] for m in made]), np.concatenate([m[1] for m in made])
    keep = rng.choice(np.where(places[:, 1] < 0.4)[0], 7000)
    way = unit(normals[keep] + rng.normal(0, 0.75, (7000, 3)))
    t = np.linspace(0, 1, 4)[None, :, None]
    bend = rng.normal(0, 0.012, (7000, 1, 3))
    strands('fuzz', places[keep][:, None] + way[:, None] * 0.034 * t + bend * t**2, 0.0014, fuzz, sides=3)


def plaster(head, look, pad):
    """A sticking plaster across the nose."""

    def patch(wide, tall, soft):
        def inside(x, z):
            z = z + 0.13 - 0.2 * x
            d = np.stack([np.abs(x) - wide + soft, np.abs(z) - tall + soft], 1)
            return np.minimum(d.max(1), 0) + length(np.maximum(d, 0)) - soft

        return inside

    box = ((-0.4, -1.5, -0.35), (0.4, -0.5, 0.1))
    model('plaster', on_skin(head, patch(0.27, 0.072, 0.07), 0.016), look, fine=0.009, box=box)
    model('pad', on_skin(head, patch(0.085, 0.056, 0.02), 0.027), pad, fine=0.009, box=box)


@avatar
def beanie():
    rng = np.random.default_rng(6)
    head = Head({
        'skin': '#e09a78', 'blush': '#c93424', 'warmth': 1.1, 'hair': '#241009',
        'skull': [((0, 0.05, 0.16), (0.98, 0.94, 0.96)), ((0, -0.1, -0.42), (0.96, 0.82, 0.66), 0.3), ((0.48, -0.42, -0.32), (0.38, 0.32, 0.34), 0.22), ((0, -0.48, -0.94), (0.36, 0.28, 0.18), 0.25)],
        'eye': {'x': 0.4, 'z': -0.02, 'r': 0.265, 'up': 0.02, 'low': 0.5, 'line': 0.1, 'tilt': -0.06, 'square': 3, 'crease': 0.16, 'lid': 1.11, 'deep': 0.7, 'iris': '#2f5a72', 'right': {'up': 0.24}},
        'nose': {'z': -0.3, 'wide': 1.45, 'size': 1.18, 'out': 0.16, 'top': 0.08, 'bridge': 0.115, 'up': 0.08},
        'lips': {'z': -0.68, 'wide': 0.22, 'full': 0.066, 'left': -0.045, 'right': -0.01, 'out': 0.02, 'tint': '#a8483c', 'share': 0.75, 'gloss': 0.4},
        'ears': {'x': 0.95, 'z': -0.22, 'size': 1.0, 'flare': 0.42},
        'lid_warmth': 0.5,
    })
    head.covers.append(lambda p: 0.56 - p[:, 2])
    head.mesh = head.finish()
    hair = material('beard', '#2c130a', rough=0.45, spec=0.4)
    beard(head, hair, rng, count=30000, length_at=0.22, chin=0.45, curl=0.03, top=-0.4, hold=0.62, size=70)
    whiskers(head, material('moustache', '#5a2a14', rough=0.32, spec=0.55), rng, curl=0.07, wide=0.36, z=-0.52, full=0.085, count=2200, out=0.05)
    for side in (-1, 1):
        lift = 0.13 if side > 0 else -0.02
        brow(head, side, [(0.12, 0.26 + lift * 0.3, 0.11), (0.32, 0.3 + lift, 0.13), (0.58, 0.3 + lift, 0.1), (0.78, 0.2 + lift, 0.03)], hair, rng, count=2000, thick=0.0054, reach=0.15)
    beanie_hat(material('wool', '#e8541f', rough=0.95, sheen=1, spec=0.1, soft=0.1), material('fibre', '#ff8a52', rough=0.9, sheen=1, spec=0.1), rng)
    plaster(head, material('plaster', '#e8b48c', rough=0.55, bump=0.3, grain=210), material('pad', '#f0cba8', rough=0.7, bump=0.2, grain=160))
    steel = silver()
    place = head.ear_at[-1]
    for b, size in ((-0.36, 0.06), (-0.26, 0.05)):
        hoop(steel, place(0.18, 0.05, b), size, 0.015, turn=-0.7)


@avatar
def dandy():
    rng = np.random.default_rng(15)
    head = Head({
        'skin': '#eeb096', 'blush': '#d03a2c', 'warmth': 1.25, 'hair': '#8b8d92',
        'skull': [((0, 0.05, 0.26), (0.9, 0.92, 1.02)), ((0, -0.1, -0.36), (0.76, 0.76, 0.7), 0.3), ((0.4, -0.46, -0.24), (0.32, 0.28, 0.28), 0.18), ((0, -0.58, -0.94), (0.22, 0.24, 0.17), 0.2)],
        'eye': {'x': 0.37, 'z': 0.04, 'r': 0.245, 'up': 0.04, 'low': 0.45, 'line': 0.12, 'tilt': -0.02, 'square': 3, 'crease': 0.15, 'lid': 1.11, 'deep': 0.7, 'iris': '#3d6f9a', 'right': {'up': 0.46, 'low': 0.55}},
        'nose': {'z': -0.32, 'wide': 1.05, 'size': 1.15, 'out': 0.24, 'top': 0.14, 'bridge': 0.1, 'up': -0.05, 'dip': -0.02},
        'lips': {'z': -0.7, 'wide': 0.17, 'full': 0.055, 'left': 0.03, 'right': 0.05, 'out': 0.02, 'tint': '#b0473e', 'share': 0.7, 'gloss': 0.4},
        'ears': {'x': 0.84, 'z': -0.1, 'size': 1.02, 'flare': 0.42},
        'lid_warmth': 0.5,
    })
    for lift in (0.0, 0.1):
        # Lines on the forehead, over the brow that is raised.
        x = np.linspace(0.12, 0.6, 7)
        line = head.clay.front(x, 0.66 + lift + 0.06 * np.sin((x - 0.12) / 0.48 * math.pi))
        head.clay.cut(tube(np.concatenate([line, np.array([[0.003, 0.007, 0.008, 0.008, 0.008, 0.006, 0.002]]).T], 1), 16), 0.035)
    head.mesh = head.finish()
    hair = material('silver hair', '#c9ccd2', rough=0.34, spec=0.5)
    line = lambda p: 0.92 - 0.75 * ease(np.abs(p[:, 0]), 0.35, 0.8) - 0.6 * ease(p[:, 1], -0.35, 0.2)
    foot, normals = roots(head, 26000, lambda p: ease(p[:, 2] - line(p), -0.02, 0.05), rng)
    front = ease(-foot[:, 1], 0.15, 0.7)

    def back(p, n, t):
        return np.stack([0.42 + p[:, 0] * 0.25, 0.9 - front * (1.2 - 2.0 * t), 0.35 + front * 1.4 * (1 - t) - 0.5 * t], 1)

    swept = comb(head, foot, normals, back, rng.uniform(0.4, 0.62, len(foot)), rng, lift=0.7, steps=13, skin=head.clay, stay=0.025)
    strands('swept', clump(swept, 260, 0.7, rng, 0.012), 0.0056, hair, sides=4)
    whiskers(head, hair, rng, curl=0.19, wide=0.4, z=-0.56, full=0.092, count=2600)
    for side in (-1, 1):
        lift = 0.17 if side > 0 else 0.0
        brow(head, side, [(0.12, 0.32 + lift * 0.4, 0.09), (0.3, 0.4 + lift, 0.13), (0.54, 0.44 + lift, 0.12), (0.76, 0.36 + lift, 0.03)], hair, rng, count=1700, thick=0.0056, reach=0.2)
    gold = silver('gold', '#e8b04a', 0.12)
    eye = head.eyes[1]
    y = eye[1] - 0.36
    spots = [(eye[0] + 0.01 + math.cos(a) * 0.33, y + math.cos(a) * 0.05, eye[2] - 0.02 + math.sin(a) * 0.33) for a in np.arange(28) / 28 * math.tau]
    wire(spots, 0.03, gold, sides=6, is_round=True)
    for a in np.arange(64) / 64 * math.tau:
        ball(gold, (eye[0] + 0.01 + math.cos(a) * 0.362, y + math.cos(a) * 0.055, eye[2] - 0.02 + math.sin(a) * 0.362), 0.013, detail=2)
    # A fine chain from the monocle to the ear.
    start, end = np.array([eye[0] + 0.36, y + 0.06, eye[2] - 0.05]), head.ear_at[1](0.12, 0.03, -0.38)
    for step in range(30):
        t = step / 29
        at = start + (end - start) * t + np.array([0.03, -0.12, -0.34]) * 4 * t * (1 - t)
        hoop(gold, at, 0.021, 0.0068, turn=(step % 2) * 1.5 + 0.2)


turban.below = 90
