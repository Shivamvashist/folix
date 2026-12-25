"""The face: head, nose, ears, eyes with lids, and brows."""

import math

import bpy
from mathutils import Vector

from clay import HEAD, ball, dress, head_shape, join, lock, material, on_head


def build_face(spec):
    skin = material('skin', spec['skin'], rough=0.46, skin=0.11, bump=0.05)
    nose = spec.get('nose', (0.15, 0.16, 0.13))
    parts = [ball(skin, detail=7, shape=head_shape(spec))]
    tip = on_head(0, -0.17, 0.05, spec)
    parts.append(ball(skin, at=tip, size=nose, detail=4))
    for side in (-1, 1):
        wing = on_head(side * nose[0] * 0.72, -0.2, 0.0, spec)
        parts.append(ball(skin, at=wing, size=(nose[0] * 0.5, 0.09, nose[2] * 0.62), detail=3))
    if spec.get('ears', True):
        for side in (-1, 1):
            parts += build_ear(skin, side)
    head = join(parts, skin, grain=spec.get('grain', 0.018), smoothing=spec.get('calm', 14))
    head.name = 'head'
    build_eyes(spec, skin)
    if spec.get('mouth'):
        build_mouth(spec)
    if spec.get('brow'):
        build_brows(spec)
    return head


def build_mouth(spec):
    """The dark line where the lips meet, laid into the crease of the head."""
    wide, smile, lean = spec['mouth'], spec.get('smile', 0.05), spec.get('smirk', 0.03)
    points = []
    for step in range(9):
        x = (step / 8 - 0.5) * 2 * wide * 1.04
        points.append(on_head(x, -0.5 + smile * min(1.4, (x / wide) ** 2) + lean * x / wide, -0.019, spec))
    look = material('mouth', spec.get('lip', '#5b2a22'), rough=0.6)
    lock(points, [0.004, 0.012, 0.015, 0.016, 0.016, 0.016, 0.015, 0.012, 0.004], look)


def build_ear(skin, side):
    at = Vector((side * 0.93, 0.04, -0.06))

    def shell(p):
        q = p.copy()
        rim = math.hypot(q.x, q.z)
        # Hollow on the side that faces forward, thick around the edge.
        if q.y < 0:
            q.y += 0.75 * max(0.0, 1 - (rim / 0.72) ** 2)
        q.x *= 1 - 0.28 * max(0.0, -q.z)
        return q

    return [
        ball(skin, at=at + Vector((side * 0.08, 0, 0)), size=(0.2, 0.09, 0.27), detail=5, shape=shell, turn=(0, side * 0.2, side * -0.45)),
        ball(skin, at=at, size=(0.12, 0.1, 0.17), detail=4),
    ]


def build_eyes(spec, skin):
    """White balls with half a lid over them. The pupils are a part of their own, to be left out."""
    eye_x, eye_z, eye_r = spec['eye']
    white = material('eye-white', '#f4f0ea', rough=0.12, coat=0.6)
    iris = material('iris', spec.get('iris', '#5a3a22'), rough=0.2, coat=0.8)
    pupil = material('pupil', '#0b0908', rough=0.35)
    shine = material('shine', '#ffffff', glow=2.2)
    lash = material('lash', spec.get('lash', '#1c1412'), rough=0.6)
    for side in (-1, 1):
        centre = on_head(side * eye_x, eye_z, 0, spec) + Vector((0, eye_r * 0.4, 0))
        eye = ball(white, at=centre, size=eye_r, detail=5)
        eye.name = f'eye{side}'
        for name, look, size, out in (
            ('iris', iris, 0.6, 0.8),
            ('pupil', pupil, 0.37, 0.86),
        ):
            disc = ball(look, at=centre + Vector((0, -eye_r * out, 0)), size=(eye_r * size, eye_r * 0.17, eye_r * size), detail=4)
            disc.name = f'gaze-{name}{side}'
        glint = ball(shine, at=centre + Vector((-eye_r * 0.2, -eye_r * 1.02, eye_r * 0.2)), size=eye_r * 0.11, detail=3)
        glint.name = f'gaze-shine{side}'
        build_lid(skin, lash, centre, eye_r, side, spec)


def build_lid(skin, lash, centre, eye_r, side, spec):
    open_by = spec.get('open', 0.5)
    tilt = spec.get('lid_tilt', 0.08) * side

    def lid(low):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=eye_r * 1.09)
        thing = bpy.context.object
        limit = -0.72 if low else open_by
        for point in thing.data.vertices:
            z, y = point.co.z / (eye_r * 1.09), point.co.y / (eye_r * 1.09)
            keep = z < limit + 0.14 * y if low else z > limit + 0.2 * (y + 1) * 0.5
            if not keep:
                point.co *= 0.86
        thing.location = centre
        thing.rotation_euler = (0, tilt, 0)
        calm = thing.modifiers.new('calm', 'SMOOTH')
        calm.factor, calm.iterations = 0.5, 3
        return dress(thing, skin)

    lid(False)
    lid(True)
    if not spec.get('lashes'):
        return
    steps = 11
    radius = math.sqrt(max(0.05, 1 - open_by**2)) * eye_r * 1.1
    points = []
    for step in range(steps):
        turn = math.pi * (0.06 + 0.88 * step / (steps - 1))
        points.append(centre + Vector((math.cos(turn) * radius, -math.sin(turn) * radius - 0.012, open_by * eye_r * 1.02 - tilt * math.cos(turn) * eye_r)))
    if side < 0:
        points.reverse()
    points.insert(0, points[0] + Vector((side * 0.045, 0.0, 0.05)))
    lock(points, [0.004] + [0.02] * 4 + [0.018] * 4 + [0.012] * 2 + [0.004], lash)


def build_brows(spec):
    brow = spec['brow']
    hair = material('brow', brow['colour'], rough=0.62)
    eye_x, eye_z, eye_r = spec['eye']
    lift, arch, thick = brow.get('lift', 0.0), brow.get('arch', 0.06), brow.get('thick', 0.065)
    for side in (-1, 1):
        tilt = brow.get('tilt', 0.0) + (brow.get('raise', 0.0) if side > 0 else 0.0)
        points, radii = [], []
        for step in range(9):
            at = step / 8
            x = side * (eye_x - eye_r * 0.95 + at * eye_r * 2.25)
            z = eye_z + eye_r * 1.55 + lift + arch * math.sin(at * math.pi * 0.9) + tilt * (0.5 - at) + (brow.get('raise', 0.0) if side > 0 else 0)
            points.append(on_head(x, min(z, HEAD.z * 0.8), 0.045, spec))
            radii.append(thick * max(0.08, (math.sin(at * math.pi) ** 0.45) * (1.12 - 0.5 * at)))
        lock(points, radii, hair, sides=4)
