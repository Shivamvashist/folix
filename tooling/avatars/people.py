"""Who can sit for a portrait. Every function builds one avatar at the origin, facing the camera."""

import math

from mathutils import Vector

from clay import HEAD, ball, cap, lock, material, on_head, picker, scalp, tousle
from face import build_face

PEOPLE = {}


def avatar(function):
    PEOPLE[function.__name__] = function
    return function


def sweep(rng, look, count, hairline, flow, length, thick, out=0.06, jitter=0.05, low=0.0):
    """Covers the skull with locks that start on it and follow `flow(theta, phi) -> direction`."""
    placed = 0
    golden = math.pi * (3 - math.sqrt(5))
    for index in range(count * 3):
        theta = math.acos(1 - 2 * (index + 0.5) / (count * 3))
        phi = (index * golden + math.pi) % (2 * math.pi) - math.pi
        edge = hairline(phi)
        if theta > edge or theta < low:
            continue
        root = scalp(theta, phi, 0.0)
        normal = root.normalized()
        way = flow(theta, phi).normalized()
        reach = length(theta, phi) * rng.uniform(0.8, 1.2)
        points = [root - normal * 0.03]
        here = root.copy()
        for step in range(1, 6):
            here = here + way * reach / 5 + normal * out * (1.4 - step * 0.5) + tousle(rng, jitter)
            floor = here.normalized()
            skull = Vector((floor.x * 0.93, floor.y * 0.92, floor.z * 1.06)).length
            if here.length < skull + 0.045:
                here = floor * (skull + 0.045)
            points.append(here.copy())
        width = thick * rng.uniform(0.75, 1.25)
        lock(points, [width * k for k in (0.7, 1.0, 1.05, 0.85, 0.5, 0.06)], look, sides=3)
        placed += 1
    return placed


def wrap(phi):
    """The same direction between -pi and pi."""
    return (phi + math.pi) % math.tau - math.pi


def hoop(look, at, radius, thick, turn=0.0, squash=1.0):
    points = [
        Vector(at) + Vector((math.cos(a) * radius * math.cos(turn), math.cos(a) * radius * math.sin(turn), math.sin(a) * radius * squash))
        for a in [math.tau * step / 16 for step in range(18)]
    ]
    return lock(points, [thick] * len(points), look)


def glasses(spec, look, radius=0.3, thick=0.03, squash=0.94):
    eye_x, eye_z, eye_r = spec['eye']
    y = on_head(eye_x, eye_z, 0, spec).y - eye_r * 0.78
    for side in (-1, 1):
        hoop(look, (side * (eye_x + 0.015), y, eye_z - 0.01), radius, thick, turn=side * 0.16, squash=squash)
        outer = Vector((side * (eye_x + radius + 0.02), y + 0.06, eye_z + 0.05))
        lock([outer, outer + Vector((side * 0.07, 0.12, 0.01)), Vector((side * 1.0, 0.0, eye_z + 0.07))], [thick] * 3, look)
    inner = eye_x - radius + 0.02
    lock([Vector((-inner, y, eye_z + 0.04)), Vector((0, y - 0.05, eye_z + 0.1)), Vector((inner, y, eye_z + 0.04))], [thick] * 3, look)


def beard(look, rng, top=1.72, thick=0.075, length=0.2, count=190, chin=0.0):
    """Locks along the jaw, thin at the cheeks and full under the chin, clear of the mouth."""
    golden = math.pi * (3 - math.sqrt(5))
    for index in range(count * 3):
        theta = math.acos(1 - 2 * (index + 0.5) / (count * 3))
        phi = (index * golden + math.pi) % math.tau - math.pi
        spot = scalp(theta, phi)
        if abs(phi) > 1.5 or theta < top + 0.3 * (1 - (abs(phi) / 1.5) ** 2):
            continue
        if abs(spot.x) < 0.33 and -0.62 < spot.z < -0.3 and phi != 0:
            continue
        way = spot.normalized()
        down = Vector((spot.x * 0.15, -0.12, -1 - chin * max(0, 1 - abs(spot.x) * 2.5)))
        points = [spot + way * 0.03]
        for step in range(1, 4):
            points.append(points[0] + down * length * step / 3 + way * 0.05 * math.sin(step / 3 * math.pi) + tousle(rng, 0.02))
        width = thick * rng.uniform(0.8, 1.2)
        lock(points, [width * 0.7, width, width * 0.8, width * 0.12], look)


def moustache(look, spec, thick=0.07):
    for side in (-1, 1):
        for row in range(3):
            points = [on_head(side * x, z - row * 0.03, 0.05, spec) for x, z in ((0.01, -0.33), (0.12, -0.345), (0.24, -0.385), (0.35, -0.45))]
            lock(points, [thick * k for k in (0.7, 1, 0.8, 0.1)], look)


@avatar
def quiff():
    rng = picker(4)
    build_face({
        'skin': '#dd9168', 'eye': (0.35, 0.05, 0.24), 'iris': '#5b3820', 'open': 0.52,
        'smile': 0.07, 'smirk': 0.04, 'mouth': 0.25, 'jaw': 0.14,
        'brow': {'colour': '#2a1a14', 'thick': 0.075, 'arch': 0.05, 'tilt': -0.05, 'raise': 0.05},
    })
    hair = material('hair', '#35221a', rough=0.45, coat=0.1)
    line = lambda phi: 0.86 + 0.8 * min(1, abs(phi) / 1.5) ** 2.6
    cap(hair, line, out=0.055, detail=7)
    top = lambda phi: 0.95 if abs(phi) < 1.2 else 1.05
    flow = lambda theta, phi: Vector((0.8 + math.sin(phi) * 0.4, 0.3 - math.cos(phi) * 0.35, 0.95 - theta * 0.5))
    sweep(rng, hair, 88, top, flow, lambda t, p: 0.78 if abs(p) < 1.2 else 0.5, 0.125, out=0.13)
    gold = material('gold', '#e6b04a', rough=0.18, metal=1)
    hoop(gold, (-1.06, -0.05, -0.36), 0.075, 0.018, turn=1.0)


@avatar
def curls():
    rng = picker(9)
    build_face({
        'skin': '#7d4a30', 'eye': (0.35, 0.04, 0.25), 'iris': '#3a2114', 'open': 0.66, 'lashes': True, 'lid_tilt': 0.12,
        'smile': 0.1, 'smirk': 0.0, 'mouth': 0.27, 'jaw': 0.16, 'nose': (0.17, 0.15, 0.13),
        'brow': {'colour': '#1d110d', 'thick': 0.05, 'arch': 0.09, 'lift': 0.02},
    })
    hair = material('hair', '#22130f', rough=0.5, coat=0.08)
    line = lambda phi: 0.86 + 1.05 * min(1, abs(phi) / 1.7) ** 1.3
    cap(hair, line, out=0.08)
    golden = math.pi * (3 - math.sqrt(5))
    for index in range(620):
        theta = math.acos(1 - 2 * (index + 0.5) / 620)
        phi = (index * golden + math.pi) % math.tau - math.pi
        if theta > line(phi) + 0.02:
            continue
        way = scalp(theta, phi).normalized()
        across = way.cross(Vector((0.3, 0.2, 1))).normalized()
        along = way.cross(across)
        start = scalp(theta, phi, 0.05) + tousle(rng, 0.03)
        radius, reach, turns = rng.uniform(0.075, 0.105), rng.uniform(0.2, 0.42), rng.uniform(1.6, 2.4)
        begin = rng.uniform(0, math.tau)
        points = []
        for step in range(13):
            at = step / 12
            swing = begin + at * turns * math.tau
            points.append(start + way * reach * at + (across * math.cos(swing) + along * math.sin(swing)) * radius)
        lock(points, [0.05] * 11 + [0.04, 0.012], hair)


@avatar
def bun():
    rng = picker(2)
    spec = {
        'skin': '#efb48e', 'eye': (0.345, 0.03, 0.235), 'iris': '#3f5a3a', 'open': 0.66, 'lashes': True, 'lid_tilt': 0.05,
        'smile': 0.09, 'smirk': -0.02, 'mouth': 0.22, 'jaw': 0.22, 'nose': (0.12, 0.14, 0.11),
        'brow': {'colour': '#7a3f1f', 'thick': 0.042, 'arch': 0.08, 'lift': 0.06},
    }
    build_face(spec)
    hair = material('hair', '#a8562a', rough=0.4, coat=0.15)
    line = lambda phi: 0.8 + 0.88 * min(1, abs(phi) / 1.45) ** 1.2
    cap(hair, lambda phi: line(phi) + 0.03, out=0.06)
    knot = Vector((0, 0.18, 1.28))
    for index in range(74):
        phi = math.tau * index / 74 - math.pi
        points = []
        for step in range(7):
            at = step / 6
            theta = line(phi) * (1 - at) + 0.2 * at
            points.append(scalp(theta, phi + 0.16 * math.sin(at * math.pi), 0.055 + 0.05 * math.sin(at * math.pi)) + tousle(rng, 0.008))
        lock(points, [0.02, 0.055, 0.065, 0.065, 0.06, 0.055, 0.04], hair)
    ball(hair, at=knot, size=0.27, detail=4)
    for index in range(15):
        tilt = math.pi * index / 15
        points = []
        for step in range(14):
            a = math.tau * step / 12 + index * 0.4
            ring = Vector((math.cos(a), math.sin(a) * math.cos(tilt), math.sin(a) * math.sin(tilt)))
            points.append(knot + ring * (0.3 + 0.03 * math.sin(a * 2 + index)))
        lock(points, [0.055] * 14, hair)
    for side in (-1, 1):
        start = scalp(1.35, side * 1.25, 0.05)
        lock([start, start + Vector((side * 0.06, -0.08, -0.22)), start + Vector((side * 0.0, -0.06, -0.46)), start + Vector((side * 0.08, -0.05, -0.62))], [0.035, 0.035, 0.025, 0.005], hair)
    glasses(spec, material('frame', '#17181c', rough=0.2, coat=1), radius=0.31, thick=0.03)


@avatar
def beanie():
    rng = picker(6)
    build_face({
        'skin': '#c98058', 'eye': (0.35, 0.0, 0.235), 'iris': '#43301f', 'open': 0.45,
        'smile': 0.05, 'smirk': 0.05, 'mouth': 0.24, 'jaw': 0.1,
        'brow': {'colour': '#241713', 'thick': 0.065, 'arch': 0.03, 'tilt': 0.02},
    })
    beard(material('beard', '#2a1a14', rough=0.55), rng, top=1.8, thick=0.05, length=0.12, count=330)
    moustache(material('lip', '#2a1a14', rough=0.55), {'eye': (0.35, 0.0, 0.235), 'smile': 0.05}, thick=0.045)
    wool = material('wool', '#e2603c', rough=0.85, bump=0.5)
    edge = lambda phi: 0.95 + 0.36 * (abs(wrap(phi)) / math.pi)
    ribs = lambda theta, phi: 0.035 * abs(math.sin(phi * 22)) + 0.12 * math.exp(-((theta) / 0.5) ** 2)
    cap(wool, edge, out=0.17, detail=7, relief=ribs)
    for row in range(4):
        points = [scalp(edge(p) - 0.03 - row * 0.075, p, 0.17 + 0.03 * math.sin(row * 1.05)) for p in [math.tau * k / 40 for k in range(42)]]
        lock(points, [0.075] * len(points), wool)
    for index in range(66):
        p = math.tau * index / 66
        points = [scalp(edge(p) + 0.02 - k * 0.09, p, 0.225 + 0.03 * math.sin(k / 3 * math.pi)) for k in range(4)]
        lock(points, [0.036] * 4, wool)


@avatar
def turban():
    rng = picker(12)
    spec = {
        'skin': '#b87350', 'eye': (0.345, 0.0, 0.225), 'iris': '#33201a', 'open': 0.58,
        'smile': 0.09, 'smirk': 0.0, 'mouth': 0.24, 'jaw': 0.1, 'ears': True,
        'brow': {'colour': '#17110f', 'thick': 0.07, 'arch': 0.06, 'tilt': -0.02},
    }
    build_face(spec)
    hair = material('beard', '#1b1310', rough=0.5)
    beard(hair, rng, top=1.72, thick=0.075, length=0.3, count=250, chin=0.45)
    moustache(hair, spec, thick=0.06)
    cloth = material('cloth', '#2f63c9', rough=0.7, bump=0.12)
    cap(cloth, lambda phi: 0.92 + 0.42 * (abs(phi) / math.pi), out=0.15, detail=6)
    # Two sides of cloth that meet in a point above the brow, each length over the one below.
    for band in range(7):
        for side in (-1, 1):
            points = []
            for step in range(25):
                at = step / 24
                p = side * (at * math.pi - 0.16 * (1 - at))
                theta = (0.9 - band * 0.135) + (0.46 + band * 0.05) * math.sin(at * math.pi * 0.5) ** 1.3
                points.append(scalp(theta, p, 0.1 + 0.045 * math.sin(math.pi * min(1, (band + 0.6) / 4)) + 0.022 * band + 0.012 * side))
            lock(points, [0.115] * 25, cloth, sides=5)
    ball(cloth, at=(0, 0.02, 1.13), size=(0.5, 0.5, 0.2), detail=5)


@avatar
def scarf():
    spec = {
        'skin': '#d99a72', 'eye': (0.34, 0.02, 0.24), 'iris': '#4b3017', 'open': 0.68, 'lashes': True, 'lid_tilt': 0.1, 'ears': False,
        'smile': 0.1, 'smirk': 0.02, 'mouth': 0.23, 'jaw': 0.18, 'nose': (0.13, 0.14, 0.115),
        'brow': {'colour': '#33201a', 'thick': 0.045, 'arch': 0.08, 'lift': 0.01},
    }
    build_face(spec)
    cloth = material('cloth', '#8f79d6', rough=0.72, bump=0.08)

    def opening(angle):
        """The edge of the cloth around the face, going round it."""
        x, z = math.sin(angle) * 0.735, math.cos(angle) * 0.8 - 0.1
        way = Vector((x, -0.62 + 0.16 * abs(math.sin(angle)), z))
        return way

    def covered(phi):
        """How far down the skull the cloth lies before the face begins."""
        for step in range(60):
            spot = scalp(step * 0.05, phi)
            if spot.y < 0 and (spot.x / 0.78) ** 2 + ((spot.z + 0.1) / 0.86) ** 2 < 1:
                return step * 0.05
        return 3.1

    cap(cloth, covered, out=0.1, detail=7)
    for layer in range(9):
        points = []
        for step in range(34):
            a = math.tau * step / 32
            edge = opening(a)
            back = layer / 8
            grown = Vector((edge.x * (1 + 0.42 * back), edge.y + 1.12 * back, (edge.z + 0.05) * (1 + 0.42 * back) + 0.03))
            fold = 0.018 * math.sin(a * 5 + layer * 1.3)
            points.append(grown * (1 + fold))
        lock(points, [0.1 + 0.05 * math.sin(back * math.pi)] * 34, cloth, sides=5)
    ball(cloth, at=(0, 0.42, 0.06), size=(1.05, 0.86, 1.13), detail=5)
    for fold in range(3):
        left = Vector((-0.78, -0.2 - fold * 0.02, -0.62 - fold * 0.1))
        right = Vector((0.72, -0.3 - fold * 0.03, -0.72 - fold * 0.1))
        low = Vector((0.02 + fold * 0.03, -0.62 - fold * 0.05, -1.06 - fold * 0.09))
        lock([left + Vector((-0.1, 0.4, 0.2)), left, (left + low) / 2 + Vector((0, -0.12, -0.08)), low, (right + low) / 2 + Vector((0, -0.12, -0.06)), right, right + Vector((0.12, 0.45, 0.25))], [0.1, 0.12, 0.12, 0.12, 0.12, 0.12, 0.09], cloth, sides=5)


@avatar
def silver():
    rng = picker(15)
    spec = {
        'skin': '#eeb494', 'eye': (0.345, 0.03, 0.225), 'iris': '#4c7396', 'open': 0.56,
        'smile': 0.08, 'smirk': 0.02, 'mouth': 0.25, 'jaw': 0.1, 'nose': (0.17, 0.18, 0.14),
        'brow': {'colour': '#cfd0d2', 'thick': 0.068, 'arch': 0.05, 'lift': 0.03},
    }
    build_face(spec)
    hair = material('beard', '#dcdcde', rough=0.5)
    beard(hair, rng, top=1.66, thick=0.07, length=0.24, count=260, chin=0.2)
    moustache(hair, spec, thick=0.07)
    glasses(spec, material('frame', '#c9893a', rough=0.18, metal=1), radius=0.29, thick=0.018, squash=1)


@avatar
def bob():
    rng = picker(21)
    build_face({
        'skin': '#f0c19c', 'eye': (0.345, 0.0, 0.24), 'iris': '#2b1a14', 'open': 0.7, 'lashes': True, 'lid_tilt': 0.16, 'ears': False,
        'smile': 0.06, 'smirk': 0.03, 'mouth': 0.21, 'jaw': 0.2, 'nose': (0.12, 0.13, 0.105),
        'brow': {'colour': '#1c1618', 'thick': 0.045, 'arch': 0.05, 'lift': 0.0},
    })
    hair = material('hair', '#1d1a20', rough=0.32, coat=0.35)
    line = lambda phi: 0.9 if abs(phi) < 0.75 else 0.9 + 1.25 * min(1, (abs(phi) - 0.75) / 0.6)
    cap(hair, line, out=0.1)
    for index in range(120):
        phi = math.tau * index / 120 - math.pi
        is_fringe = abs(phi) < 0.82
        end = (0.98 + 0.03 * math.sin(index)) if is_fringe else 2.12 + 0.05 * math.sin(index * 2.1)
        points = []
        for step in range(8):
            at = step / 7
            theta = 0.06 + (end - 0.06) * at
            lift = 0.09 + (0.09 if is_fringe else 0.2) * math.sin(at * math.pi * 0.72)
            place = scalp(min(theta, 1.6), phi, lift)
            if theta > 1.6:
                place = scalp(1.6, phi, lift) + Vector((-math.sin(phi) * 0.16 * (theta - 1.6), 0, -(theta - 1.6) * 1.15))
            points.append(place + tousle(rng, 0.006))
        lock(points, [0.03, 0.06, 0.075, 0.08, 0.08, 0.08, 0.07, 0.035], hair)


@avatar
def robot():
    shell = material('shell', '#e9e6df', rough=0.3, coat=0.5)
    dark = material('screen', '#14161a', rough=0.42, coat=0.12)
    accent = material('signal', '#ff7a45', rough=0.35, coat=0.6)
    metal = material('metal', '#9aa0a8', rough=0.25, metal=1)

    def box(power):
        def shape(p):
            way = p.normalized()
            size = sum(abs(part) ** power for part in way) ** (1 / power)
            return way / size

        return shape

    ball(shell, size=(0.98, 0.84, 0.86), detail=6, shape=box(5))
    ball(dark, at=(0, -0.3, 0.02), size=(0.8, 0.6, 0.62), detail=6, shape=box(5))
    for side in (-1, 1):
        ball(metal, at=(side * 1.02, 0, 0), size=(0.1, 0.24, 0.24), detail=5, shape=box(4))
        ball(accent, at=(side * 1.12, 0, 0), size=(0.09, 0.16, 0.16), detail=5)
    lock([Vector((0, 0, 0.8)), Vector((0, 0, 1.0)), Vector((0.03, 0, 1.2))], [0.035] * 3, metal)
    ball(accent, at=(0.03, 0, 1.28), size=0.12, detail=5)
    light = material('light', '#ffd9a8', glow=1.6)
    lock([Vector((-0.2, -0.925, -0.3)), Vector((-0.08, -0.93, -0.36)), Vector((0.08, -0.93, -0.36)), Vector((0.2, -0.925, -0.3))], [0.022] * 4, light)
    white = material('eye-white', '#f7f4ee', rough=0.15, coat=0.6)
    pupil = material('pupil', '#0b0908', rough=0.35)
    shine = material('shine', '#ffffff', glow=2.2)
    for side in (-1, 1):
        eye = ball(white, at=(side * 0.34, -0.84, 0.1), size=(0.23, 0.12, 0.23), detail=5)
        eye.name = f'eye{side}'
        ball(pupil, at=(side * 0.34, -0.95, 0.1), size=(0.12, 0.03, 0.12), detail=4).name = f'gaze-pupil{side}'
        ball(shine, at=(side * 0.34 - 0.045, -0.985, 0.145), size=0.027, detail=3).name = f'gaze-shine{side}'


@avatar
def cat():
    rng = picker(31)
    fur = material('fur', '#e39a4e', rough=0.62, bump=0.3)
    pale = material('pale', '#f6e6d0', rough=0.62, bump=0.3)
    stripe = material('stripe', '#b8652a', rough=0.62)
    pink = material('pink', '#e78f86', rough=0.4, coat=0.3)
    spec = {
        'skin': '#e39a4e', 'eye': (0.38, 0.04, 0.27), 'iris': '#7fa04a', 'open': 0.7, 'lid_tilt': -0.14, 'ears': False,
        'mouth': 0, 'jaw': 0.1, 'cheek': 0.1, 'nose': (0.05, 0.05, 0.05),
    }
    head = build_face(spec)
    head.scale = (1.08, 1, 0.92)
    for side in (-1, 1):
        ball(pale, at=(side * 0.17, -0.86, -0.36), size=(0.25, 0.2, 0.19), detail=5)
        cone = lambda p: Vector((p.x * (1 - 0.82 * max(0, p.z) ** 0.9), p.y * (1 - 0.7 * max(0, p.z)), p.z))
        ball(fur, at=(side * 0.6, 0.02, 0.76), size=(0.36, 0.2, 0.5), detail=5, shape=cone, turn=(0, side * 0.32, 0))
        ball(pink, at=(side * 0.6, -0.1, 0.74), size=(0.22, 0.14, 0.36), detail=5, shape=cone, turn=(0, side * 0.32, 0))
        for row in range(3):
            start = Vector((side * 0.26, -1.0, -0.33 - row * 0.05))
            lock([start, start + Vector((side * 0.4, -0.02, 0.05 - row * 0.06)), start + Vector((side * 0.82, 0.08, 0.02 - row * 0.13))], [0.011, 0.01, 0.002], pale)
        for row in range(2):
            lock([Vector((side * 0.98, -0.28, -0.05 - row * 0.2)), Vector((side * 0.82, -0.5, -0.09 - row * 0.2)), Vector((side * 0.68, -0.66, -0.1 - row * 0.2))], [0.03, 0.05, 0.01], stripe)
    ball(pale, at=(0, -0.78, -0.56), size=(0.2, 0.17, 0.12), detail=5)
    ball(pink, at=(0, -1.06, -0.24), size=(0.085, 0.06, 0.06), detail=4)
    for x in (-0.2, 0, 0.2):
        lock([on_head(x * 0.8, 0.86, 0.0, spec) * 0.96, on_head(x * 0.72, 0.66, 0.0, spec), on_head(x * 0.5, 0.46, 0.0, spec)], [0.05, 0.055, 0.01], stripe)
