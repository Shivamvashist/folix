"""A head: skull, lids, nose, lips and ears melted into one piece, painted, with two eyes in it."""

import math

import numpy as np

from groom import comb, strands, unit
from looks import ball, colour, material, painted
from sculpt import Clay, Shape, bell, clamp, ease, ellipsoid, length, smooth_line, to_mesh, tube, turned

SIDES = (-1, 1)


class Head:
    """Made in three steps: `Head(spec)`, then anything a character adds to `clay`, then `finish()`."""

    def __init__(self, spec):
        self.spec = spec
        self.paints = []
        #: Things that lie on the skin: next to them it is dark and red.
        self.covers = []
        skull = spec['skull']
        self.clay = Clay(ellipsoid(*skull[0][:2]))
        for at, size, soft in skull[1:]:
            for side in SIDES if at[0] else (1,):
                self.clay.add(ellipsoid((at[0] * side, *at[1:]), size), soft)
        self.eyes = {}
        for side in SIDES:
            self.set_eye(side)
        self.build_nose()
        if spec.get('lips'):
            self.build_lips()
        if spec.get('grin'):
            self.build_grin()
        if spec.get('ears'):
            for side in SIDES:
                self.build_ear(side)

    # Eyes -------------------------------------------------------------------------------------

    def lid(self, side):
        """The heights of both lids over the width of an eye, in shares of its radius. -1 is the inner corner."""
        eye = {**self.spec['eye'], **self.spec['eye'].get('left' if side < 0 else 'right', {})}
        return eye

    def edges(self, side, u):
        eye = self.lid(side)
        line = eye.get('tilt', 0.0) * u + eye.get('line', 0.0)
        away = clamp(np.abs(u))
        up = line + (eye['up'] + eye.get('slope', 0.0) * u) * (1 - away ** eye.get('square', 2.4))
        low = line - eye['low'] * (1 - away**2.2)
        return up, low

    def set_eye(self, side):
        eye = self.lid(side)
        x, z, r = eye['x'] * side, eye['z'], eye['r']
        skin = self.clay.front(x, z)[0]
        centre = skin + np.array([0, r * eye.get('deep', 0.62), 0])
        self.eyes[side] = centre
        # A hollow for the eye, the ball of the lids in it, and then the opening between them.
        self.clay.cut(ellipsoid(centre + [0, -r * 1.05, r * 0.12], (r * 1.42, r * 0.62, r * 1.18)), r * 0.7)
        self.clay.add(ellipsoid(centre, r * eye.get('lid', 1.13)), r * eye.get('crease', 0.2))
        if eye.get('shut'):
            return
        wide = eye.get('wide', 0.97)

        def opening(p):
            q = (p - centre) / r
            u = q[:, 0] * side / wide
            up, low = self.edges(side, u)
            flat = np.maximum(np.maximum(q[:, 2] - up, low - q[:, 2]) * 0.86, (np.abs(u) - 1) * wide)
            return np.maximum(flat, q[:, 1] - 0.05) * r

        self.clay.cut(Shape(opening, centre, r * 1.6), r * 0.09)

    def on_lid(self, side, u, out=1.15, is_low=False):
        """Places along the edge of a lid."""
        eye = self.lid(side)
        r = eye['r']
        up, low = self.edges(side, np.asarray(u, float))
        x, z = np.asarray(u) * eye.get('wide', 0.97) * 0.99, low if is_low else up
        y = -np.sqrt(np.maximum(0.02, out**2 - x**2 - z**2))
        return self.eyes[side] + np.stack([x * side, y, z], -1) * r

    # Nose -------------------------------------------------------------------------------------

    def build_nose(self):
        nose = self.spec['nose']
        z, wide, size, out = nose['z'], nose.get('wide', 1.0), nose.get('size', 1.0), nose.get('out', 0.1)
        up = nose.get('up', 0.0)
        top = self.clay.front(0, nose.get('top', z + 0.42), -nose.get('bridge', 0.09) * 0.45)[0]
        tip = self.clay.front(0, z)[0] + [0, -out, 0]
        thick = nose.get('bridge', 0.09)
        between = (top + tip) / 2 + [0, nose.get('dip', 0.02), 0.01]
        self.clay.add(tube([(*top, thick * 0.8), (*between, thick), (*(tip + [0, 0.05, 0.03]), thick * 1.1 * size)]), 0.13)
        self.clay.add(ellipsoid(tip, np.array([0.13 * wide, 0.12, 0.108]) * size), 0.06)
        for side in SIDES:
            wing = tip + np.array([side * 0.115 * wide, 0.075, -0.012 + up * 0.2]) * size
            self.clay.add(ellipsoid(wing, np.array([0.062 * wide, 0.085, 0.07]) * size, turned(z=side * 0.35)), 0.035)
        for side in SIDES:
            hole = tip + np.array([side * 0.074 * wide, 0.028 - up * 0.2, -0.082 + up * 0.22]) * size
            self.clay.cut(ellipsoid(hole, np.array([0.036 * wide, 0.052, 0.04]) * size, turned(y=side * 0.4, x=-0.5)), 0.02)
        self.tip = tip
        self.nostrils = [tip + np.array([side * 0.078 * wide, 0.05 - up * 0.2, -0.06 + up * 0.22]) * size for side in SIDES]

    # Mouth ------------------------------------------------------------------------------------

    def build_lips(self):
        """Two lips with a bow above and a fold between them. `left` and `right` raise the corners."""
        lips = self.spec['lips']
        z, wide, full, x0 = lips['z'], lips['wide'], lips.get('full', 0.06), lips.get('x', 0.0)
        left, right, gap = lips.get('left', 0.0), lips.get('right', 0.0), lips.get('gap', 0.0)
        out = lips.get('out', 0.02)

        def rise(u):
            return np.where(u < 0, left, right) * np.abs(u) ** 1.8

        u = np.linspace(-1, 1, 15)
        body = np.sqrt(np.maximum(0, 1 - np.abs(u) ** 2.4))
        bow = lips.get('bow', 0.35)
        shelf = z + rise(u)
        above = shelf + gap * body + full * 0.55 * body * (1 - bow * bell(u, 0.2) + bow * 0.55 * bell(np.abs(u) - 0.33, 0.2))
        below = shelf - gap * body - full * lips.get('low', 0.72) * body
        seat = self.clay.front(x0 + u * wide, shelf)[:, 1]
        self.lip_lines = []
        for line, thick, push in ((above, full * 0.6, out), (below, full * lips.get('low', 0.72) * 0.98, out * 1.1)):
            points = np.stack([x0 + u * wide, seat - push * body + thick * 0.25, line, 0.012 + thick * body], 1)
            worm = tube(points, 30, flat=(np.array([0, 1.0, 0]), 0.82))
            self.lip_lines.append(worm)
        for side, lift in ((-1, left), (1, right)):
            # Flesh gathers at a corner that is raised.
            corner = self.clay.front(x0 + side * wide * 1.12, z + lift)[0]
            self.clay.cut(ellipsoid(corner, (0.05, 0.05, 0.075)), 0.09)
            if lift > 0.03:
                self.clay.add(ellipsoid(self.clay.front(x0 + side * (wide * 1.12 + 0.13), z + lift + 0.05, -0.1)[0], (0.12, 0.15, 0.15)), 0.12)
        for side in SIDES if lips.get('groove', True) else ():
            self.clay.add(tube([(*self.clay.front(side * 0.035, z + full * 1.5 + 0.13, 0.0)[0], 0.02), (*self.clay.front(x0 + side * 0.05, z + full * 1.2, 0.0)[0], 0.022)], 4), 0.05)
        for worm in self.lip_lines:
            self.clay.add(worm, 0.024)
        seam = np.stack([x0 + u * wide * 0.99, seat - out * body - full * 0.62 * body - 0.012, shelf, np.full(15, 0.009) + gap * 0.9 * body], 1)
        self.seam = tube(seam, 30, flat=(np.array([0, 1.0, 0]), 0.3 if gap else 0.55))
        self.clay.cut(self.seam, 0.022)

    def smile(self, u):
        """The upper and the lower edge of an open mouth over its width."""
        grin = self.spec['grin']
        away = clamp(np.abs(u))
        line = grin['z'] + grin['lift'] * away ** grin.get('bend', 1.7) + grin.get('skew', 0.0) * u
        return line, line - grin['open'] * np.maximum(0, 1 - away ** grin.get('round', 2.6)) ** 0.8

    def build_grin(self):
        """A wide open mouth: a hollow with a rim of lip around it, and cheeks pushed up at its ends."""
        grin = self.spec['grin']
        wide, x0, lip = grin['wide'], grin.get('x', 0.0), grin.get('lip', 0.045)
        u = np.linspace(-1, 1, 25)
        top, low = self.smile(u)
        for side in SIDES:
            at = self.clay.front(x0 + side * (wide + 0.1), self.smile(np.array(side * 1.0))[0] + 0.1, -0.1)[0]
            self.clay.add(ellipsoid(at, np.array([0.2, 0.2, 0.22]) * grin.get('cheek', 1.0)), 0.16)
        seats = [self.clay.front(x0 + u * wide, line) for line in (top, low)]
        self.grin_seat = lambda x: np.interp(x, x0 + u * wide, seats[0][:, 1] * 0.5 + seats[1][:, 1] * 0.5)
        back = grin.get('back', -0.2)

        def hollow(p):
            v = (p[:, 0] - x0) / wide
            up, down = self.smile(v)
            flat = np.maximum(np.maximum(p[:, 2] - up, down - p[:, 2]) * 0.8, (np.abs(v) - 1) * wide)
            return np.maximum(flat, p[:, 1] - back)

        self.hollow = hollow
        rims = []
        for seat, push in zip(seats, (0.35, 0.45)):
            body = np.sqrt(np.maximum(0, 1 - np.abs(u) ** 6))
            rims.append(tube(np.stack([seat[:, 0], seat[:, 1] - lip * push * body, seat[:, 2], lip * (0.6 + 0.4 * body)], 1), 40))
        for rim in rims:
            self.clay.add(rim, 0.07)
        self.clay.cut(Shape(hollow, (x0, -0.6, grin['z'] - grin['open'] / 2), wide + 0.7), 0.035)
        self.lip_lines = rims

    def paint_grin(self, places, mix, wet):
        grin = self.spec['grin']
        near = np.min([rim(places) for rim in self.lip_lines], 0)
        mix((1 - ease(near, 0.0, 0.03)) * grin.get('share', 0.55), colour(grin.get('tint', '#c4433a')))
        inside = ease(places[:, 1] - self.grin_seat(places[:, 0]), 0.03, 0.12) * (1 - ease(self.hollow(places), 0.01, 0.05))
        mix(inside * 0.97, colour('#240406'))
        np.maximum(wet, (1 - ease(near, 0.0, 0.03)) * 0.5, out=wet)

    # Ears -------------------------------------------------------------------------------------

    def build_ear(self, side):
        """A shell with a rolled rim, a fold inside, a hollow and a lobe."""
        ear = self.spec['ears']
        size, flare = ear.get('size', 1.0), ear.get('flare', 0.55)
        at = np.array([ear['x'] * side, ear.get('y', 0.02), ear['z']])
        # Its own axes: away from the head, up, and out of the shell towards the front.
        frame = turned(y=side * ear.get('lean', 0.16), z=side * -flare) @ np.diag([side, 1, 1])
        place = lambda a, f, b: at + frame @ (np.array([a, -f, b]) * size)
        worm = lambda points, **more: tube([(*place(a, f, b), t * size) for a, f, b, t in points], **more)
        add, cut = self.clay.add, self.clay.cut
        add(ellipsoid(place(0.13, -0.05, 0), np.array([0.25, 0.07, 0.36]) * size, frame), 0.05)
        add(ellipsoid(place(0.1, -0.02, -0.29), np.array([0.105, 0.07, 0.13]) * size, frame), 0.07)
        rim = ((0.0, 0.06, 0.02, 0.03), (0.02, 0.055, 0.26, 0.045), (0.16, 0.045, 0.375, 0.05), (0.31, 0.04, 0.27, 0.05), (0.355, 0.04, 0.06, 0.046), (0.29, 0.04, -0.15, 0.042), (0.18, 0.04, -0.31, 0.04))
        add(worm(rim, count=26), 0.03)
        cut(worm(((0.06, 0.045, 0.2, 0.03), (0.17, 0.045, 0.29, 0.032), (0.26, 0.04, 0.2, 0.03), (0.28, 0.04, 0.03, 0.026), (0.24, 0.035, -0.1, 0.018)), count=18), 0.045)
        add(worm(((0.12, 0.04, 0.19, 0.026), (0.2, 0.045, 0.08, 0.034), (0.2, 0.045, -0.08, 0.034), (0.13, 0.04, -0.18, 0.034)), count=14), 0.035)
        cut(ellipsoid(place(0.08, 0.075, -0.03), np.array([0.1, 0.1, 0.14]) * size, frame), 0.04)
        add(ellipsoid(place(-0.005, 0.06, -0.05), np.array([0.035, 0.05, 0.055]) * size, frame), 0.035)
        self.ear_at = {**getattr(self, 'ear_at', {}), side: place}

    # Paint ------------------------------------------------------------------------------------

    def flush(self, at, reach, share=0.5, tint=None):
        """A place where the blood shows. `at` may be one place or a function of all of them."""
        self.paints.append((at, reach, share, colour(tint or self.spec.get('blush', '#c9432f'))))

    def paint(self, places):
        spec = self.spec
        skin = np.tile(colour(spec['skin']), (len(places), 1))
        wet = np.zeros(len(places))

        def mix(share, tint):
            skin[:] = skin * (1 - share[:, None]) + tint * share[:, None]

        blush, warmth = colour(spec.get('blush', '#c9432f')), spec.get('warmth', 1.0)
        spots = [(self.tip, 0.17, 0.42), (self.tip + [0, 0.1, -0.12], 0.09, 0.4)]
        for side in SIDES:
            r = spec['eye']['r']
            spots.append((self.eyes[side] + [side * 0.12, -r * 0.7, -r * 1.55], 0.3, 0.3))
            spots.append((self.eyes[side] + [0, -r * 0.9, r * 0.7], r * 0.95, spec.get('lid_warmth', 0.3)))
            if spec.get('ears'):
                spots.append((self.ear_at[side](0.12, 0.05, -0.02), 0.2, 0.55))
                spots.append((self.ear_at[side](0.2, 0.02, 0), 0.42, 0.3))
        for at, reach, share in spots:
            mix(bell(length(places - at), reach) * share * warmth, blush)
        for at, reach, share, tint in self.paints:
            mix(clamp(at(places) if callable(at) else bell(length(places - at), reach) * share), tint)
        for at in self.nostrils:
            mix(bell(length(places - at), 0.036 * spec['nose'].get('size', 1.0)) * 0.95, colour('#3a0f0d'))
        if spec.get('grin'):
            self.paint_grin(places, mix, wet)
        if spec.get('lips'):
            near = np.min([worm(places) for worm in self.lip_lines], 0)
            share = 1 - ease(near, 0.003, 0.02)
            mix(share * spec['lips'].get('share', 0.9), colour(spec['lips']['tint']))
            wet = np.maximum(wet, share * spec['lips'].get('gloss', 0.6))
            mix((1 - ease(self.seam(places), 0.0, 0.016)) * 0.75, colour('#3a0f0d'))
        # Where little light gets in, the skin glows red instead of going grey.
        deep = colour(spec.get('deep', '#7d150d'))
        normals = self.normals
        open_sky = np.min([clamp(self.clay(places + normals * far) / far) for far in (0.07, 0.16, 0.3)], 0)
        mix((1 - ease(open_sky, 0.1, 0.95)) * spec.get('shade', 0.55), deep)
        for cover in self.covers:
            mix(np.exp(-np.maximum(cover(places), 0) / 0.055) * 0.62, deep)
        if spec['eye'].get('liner'):
            for side in SIDES:
                share = self.line_eye(side, places)
                mix(share, colour(spec['eye']['liner']))
        return np.concatenate([skin, wet[:, None]], 1)

    def line_eye(self, side, places):
        """A dark line along the upper lid that ends in a wing."""
        eye = self.lid(side)
        q = (places - self.eyes[side]) / eye['r']
        u = q[:, 0] * side / eye.get('wide', 0.97)
        up, _ = self.edges(side, clamp(u, -1, 1))
        thick = eye.get('line_wide', 0.13) * ease(u, -1.1, 0.6)
        line = (1 - ease(q[:, 2] - up, thick, thick + 0.05)) * ease(q[:, 2] - up, -0.2, -0.1) * (u > -1) * (u < 1.03)
        wing = u - 1
        slant = up + 0.05 + 0.62 * wing
        tail = (1 - ease(np.abs(q[:, 2] - slant), 0.07 * (1 - wing / 0.55), 0.1 * (1 - wing / 0.55) + 0.02)) * (wing > -0.12) * (wing < 0.5)
        return np.maximum(line, tail) * (q[:, 1] < 0.1)

    def is_bare_of_ears(self):
        """1 on the skull, 0 on an ear."""
        bare = np.ones(len(self.places))
        for side, place in getattr(self, 'ear_at', {}).items():
            q = (self.places - place(0.16, 0.02, 0)) / (np.array([0.33, 0.42, 0.52]) * self.spec['ears'].get('size', 1.0))
            bare *= ease(length(q), 0.88, 1.0)
        return bare

    # Done -------------------------------------------------------------------------------------

    def finish(self, look=None):
        self.places, faces = self.clay.cast()
        self.normals = self.clay.normal(self.places)
        self.look = look or painted('skin', rough=self.spec.get('rough', 0.4))
        head = to_mesh('head', self.places, faces, self.look, self.paint(self.places))
        for side in SIDES:
            self.build_ball(side)
        return head

    def build_ball(self, side):
        """The white is one ball. What looks out of it is a part of its own, to be left out."""
        eye, at = self.lid(side), self.eyes[side]
        r, name = eye['r'], 'baked' if self.spec['eye'].get('is_baked') else 'gaze'
        white = material('eye-white', self.spec.get('white', '#efe9e4'), rough=0.16, coat=0.7, soft=0.1)
        ball(white, at, r, detail=6).name = f'eye{side}'
        if eye.get('shut'):
            return
        look_x, look_z = self.spec['eye'].get('look', (0.0, 0.0))
        way = unit(np.array([look_x, -1.0, look_z]))
        for part, look, wide in (('iris', iris(self.spec['eye']['iris']), 0.62), ('pupil', material('pupil', '#050404', rough=0.12, coat=1), 0.33)):
            lift = {'iris': 1.004, 'pupil': 1.009}[part]
            ball_cap(look, at, r * lift, wide, way).name = f'{name}-{part}{side}'
        shine = material('shine', '#ffffff', glow=3)
        spot = unit(way + np.array([-0.2, 0, 0.23]))
        ball(shine, at + spot * r * 1.012, (r * 0.115, r * 0.02, r * 0.13), detail=3).name = f'{name}-shine{side}'


def ball_cap(look, at, radius, wide, way, rings=14, sides=64):
    """The part of a ball around a direction, `wide` as a share of its radius."""
    right = unit(np.cross(way, [0, 0, 1.0]))
    up = np.cross(right, way)
    places, faces = [at + way * radius], []
    most = math.asin(wide)
    for ring in range(1, rings + 1):
        a = most * ring / rings
        for step in range(sides):
            t = math.tau * step / sides
            places.append(at + radius * (way * math.cos(a) + math.sin(a) * (right * math.cos(t) + up * math.sin(t))))
    for ring in range(rings):
        for step in range(sides):
            after = (step + 1) % sides
            here = lambda k, s: 0 if k == 0 else 1 + (k - 1) * sides + s
            faces.append((here(ring, step), here(ring, after), here(ring + 1, after), here(ring + 1, step)))
    paint = np.ones((len(places), 4))
    paint[:, 0] = np.concatenate([[0], np.repeat(np.arange(1, rings + 1) / rings, sides)])
    turn = np.tile(np.arange(sides) / sides, rings)
    paint[1:, 1] = 0.5 + 0.5 * np.sin(turn * math.tau * 23) * np.sin(turn * math.tau * 9 + 1)
    return to_mesh('cap', np.array(places), np.array(faces), look, paint)


def iris(tint):
    """Dark at its edge, lighter towards the middle, with fine rays."""
    made = material('iris', tint, rough=0.12, coat=1)
    nodes, links = made.node_tree.nodes, made.node_tree.links
    paint, parts, ramp, ray = [nodes.new(f'ShaderNode{kind}') for kind in ('VertexColor', 'SeparateRGB', 'ValToRGB', 'MixRGB')]
    paint.layer_name = 'paint'
    base = colour(tint)
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0.45, (*np.minimum(1, base * 2.4 + 0.02), 1)
    stops[1].position, stops[1].color = 0.82, (*(base * 1.1), 1)
    edge = stops.new(0.98)
    edge.color = (*(base * 0.12), 1)
    ray.blend_type, ray.inputs['Fac'].default_value = 'MULTIPLY', 0.4
    links.new(paint.outputs['Color'], parts.inputs['Image'])
    links.new(parts.outputs['R'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], ray.inputs['Color1'])
    links.new(parts.outputs['G'], ray.inputs['Color2'])
    links.new(ray.outputs['Color'], nodes['Principled BSDF'].inputs['Base Color'])
    return made


def lashes(head, side, look, count=13, reach=0.17, thick=0.012, u=(-0.55, 1.0)):
    """Thick lashes that curl up from the edge of the lid, longer on the outside."""
    at = np.linspace(*u, count)
    foot = head.on_lid(side, at, 1.12)
    share = (at - u[0]) / (u[1] - u[0])
    line = []
    for t in np.linspace(0, 1, 7):
        way = np.stack([side * (0.2 + 0.75 * share), np.full(count, -0.75), 0.25 + 0.2 * share + t * 0.9], 1)
        line.append(foot + unit(way) * (reach * (0.55 + 0.45 * share))[:, None] * t)
    return strands('lash', np.stack(line, 1), thick, look, sides=6, tip=0.05, belly=0.1)


def brow(head, side, line, look, rng, count=700, thick=0.0048, reach=0.13, out=0.012):
    """Hair by hair along `line`: rows of `(x, z, width)` from the nose to the temple."""
    line = smooth_line(line, 40)
    t = rng.uniform(0, 1, count) ** 0.9
    at = line[(t * 39).astype(int)]
    across = rng.uniform(-0.5, 0.5, count)
    x, z = at[:, 0] * side, at[:, 1] + across * at[:, 2]
    foot = head.clay.front(x, z)
    normals = head.clay.normal(foot)
    ahead = line[np.minimum(39, (t * 39).astype(int) + 3)] - at
    way = np.stack([ahead[:, 0] * side, np.zeros(count), ahead[:, 1]], 1)
    way = unit(way) + np.array([0, 0, 1.0]) * ((0.55 - t * 0.9)[:, None]) - np.array([0, 0, 1.0]) * (across * 0.9)[:, None]
    grown = comb(head, foot, normals, lambda p, n, k: way, reach * rng.uniform(0.7, 1.15, count) * (1 - 0.35 * t), rng, lift=0.28, steps=6, skin=head.clay, stay=out)
    grown += rng.normal(0, 0.003, grown.shape)
    return strands('brow', grown, thick, look, sides=4)
