"""Shared parts for the avatars: materials, a clay head, eyes, hair locks and the studio."""

import math
import random

import bpy
from mathutils import Vector, noise

HEAD = Vector((0.93, 0.92, 1.06))


def srgb(value):
    """'#rrggbb' to the linear colour Blender works in."""
    parts = [int(value[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in parts], 1)


def material(name, colour, rough=0.5, skin=0.0, coat=0.0, metal=0.0, glow=0.0, bump=0.0):
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    shader = nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = srgb(colour)
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Clearcoat'].default_value = coat
    shader.inputs['Specular'].default_value = 0.45
    if skin:
        shader.inputs['Subsurface'].default_value = skin
        shader.inputs['Subsurface Radius'].default_value = (0.32, 0.12, 0.07)
        shader.inputs['Subsurface Color'].default_value = srgb(colour)
    if glow:
        shader.inputs['Emission'].default_value = srgb(colour)
        shader.inputs['Emission Strength'].default_value = glow
    if bump:
        grain, relief = nodes.new('ShaderNodeTexNoise'), nodes.new('ShaderNodeBump')
        grain.inputs['Scale'].default_value = 55
        grain.inputs['Detail'].default_value = 3
        relief.inputs['Strength'].default_value = bump
        relief.inputs['Distance'].default_value = 0.02
        links.new(grain.outputs['Fac'], relief.inputs['Height'])
        links.new(relief.outputs['Normal'], shader.inputs['Normal'])
    return made


def dress(thing, look, smooth=True):
    thing.data.materials.clear()
    thing.data.materials.append(look)
    if smooth and thing.type == 'MESH':
        thing.data.polygons.foreach_set('use_smooth', [True] * len(thing.data.polygons))
        thing.data.update()
    return thing


def ball(look, at=(0, 0, 0), size=(1, 1, 1), detail=4, shape=None, turn=(0, 0, 0)):
    """A sphere whose points can be moved by `shape(point) -> point` before it is sized."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1)
    thing = bpy.context.object
    if shape:
        for point in thing.data.vertices:
            point.co = shape(point.co.copy())
    thing.scale = size if hasattr(size, '__len__') else (size, size, size)
    thing.location, thing.rotation_euler = at, turn
    return dress(thing, look)


def bell(distance, width):
    return math.exp(-((distance / width) ** 2))


def head_shape(spec):
    """The skull and face as one surface: cheeks, sockets, lips and a crease for the mouth."""
    eye_x, eye_z, eye_r = spec['eye']
    smile = spec.get('smile', 0.05)
    lean = spec.get('smirk', 0.03)
    jaw = spec.get('jaw', 0.2)
    cheek = spec.get('cheek', 0.07)
    wide = spec.get('mouth') or 0.25
    chisel = spec.get('chisel', 0)
    bridge = 0.06 + 0.05 * chisel
    lips = 1 if spec.get('mouth') else 0

    def shape(p):
        way = p.normalized()
        q = Vector((way.x * HEAD.x, way.y * HEAD.y, way.z * HEAD.z))
        low = max(0.0, -way.z)
        # A round box more than an egg: full at the jaw, flat under the chin.
        if chisel:
            # Cheekbones, a corner to the jaw, then straight down to a square chin.
            q.x *= 1 + 0.035 * bell(way.z + 0.12, 0.22) + 0.05 * chisel * bell(way.z + 0.62, 0.17) - jaw * low**2.6
            q.z *= 1 + 0.09 * chisel * low**1.5
        else:
            q.x *= 1 + 0.08 * bell(way.z + 0.55, 0.3) - jaw * 0.8 * low**3
            q.z *= 1 - 0.02 * low**3
        q.y *= 1 - 0.05 * low
        front = max(0.0, -way.y)
        if front > 0:
            for side in (-1, 1):
                q += way * cheek * bell((Vector((q.x - side * 0.47, q.z + 0.3))).length, 0.3) * front
                socket = Vector(((q.x - side * eye_x) / 1.15, q.z - eye_z)).length
                q -= way * 0.16 * bell(socket, eye_r * 1.12) * front
                q += way * 0.05 * bell(Vector(((q.x - side * eye_x) / 1.9, q.z - eye_z - eye_r * 1.45)).length, 0.13) * front
            q += way * 0.07 * bell(Vector((q.x / 1.5, q.z + 0.86)).length, 0.22) * front
            q += way * bridge * bell(q.x, 0.085 - 0.012 * chisel) * bell(q.z - 0.02, 0.2) * front
            line = -0.5 + smile * min(1.4, (q.x / wide) ** 2) + lean * q.x / wide
            across = lips * bell(max(0.0, abs(q.x) - wide * 0.8), 0.07)
            off = q.z - line
            q += way * 0.045 * (bell(off - 0.055, 0.05) + 1.15 * bell(off + 0.062, 0.058)) * across * front * bell(q.x, wide * 0.95)
            q -= way * 0.075 * bell(off, 0.017) * across * front
        return q

    return shape


def on_head(x, z, out=0.0, spec=None):
    """The point of the face in front of (x, z), `out` above the skin."""
    shape = head_shape(spec)
    y = -math.sqrt(max(0.02, 1 - (x / HEAD.x) ** 2 - (z / HEAD.z) ** 2)) * HEAD.y
    way = Vector((x / HEAD.x, y / HEAD.y, z / HEAD.z)).normalized()
    return shape(way) + way * out


def join(things, look, grain=0.018, smoothing=6):
    """Melts parts into one piece of clay."""
    bpy.ops.object.select_all(action='DESELECT')
    for thing in things:
        thing.select_set(True)
    bpy.context.view_layer.objects.active = things[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.join()
    whole = bpy.context.object
    melt = whole.modifiers.new('melt', 'REMESH')
    melt.mode, melt.voxel_size, melt.use_smooth_shade = 'VOXEL', grain, True
    calm = whole.modifiers.new('calm', 'SMOOTH')
    calm.factor, calm.iterations = 0.5, smoothing
    return dress(whole, look)


def lock(points, radii, look, sides=3, flat=1.0, twist=0.0):
    """One lock of hair: a tube through `points`, thick or thin by `radii`."""
    curve = bpy.data.curves.new('lock', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth, curve.bevel_resolution, curve.resolution_u = 1.0, sides, 8
    curve.use_fill_caps = True
    line = curve.splines.new('NURBS')
    line.points.add(len(points) - 1)
    for spot, place, radius in zip(line.points, points, radii):
        spot.co = (*place, 1)
        spot.radius = radius
        spot.tilt = twist
    line.use_endpoint_u, line.order_u = True, 4
    thing = bpy.data.objects.new('lock', curve)
    bpy.context.collection.objects.link(thing)
    curve.materials.append(look)
    thing.scale = (1, flat, 1)
    return thing


def scalp(theta, phi, out=0.0):
    """A place on the skull. theta: 0 at the crown to pi; phi: 0 at the front, turning left."""
    way = Vector((math.sin(theta) * math.sin(phi), -math.sin(theta) * math.cos(phi), math.cos(theta)))
    return Vector((way.x * HEAD.x, way.y * HEAD.y, way.z * HEAD.z)) + way * out


def tousle(rng, amount):
    return Vector([rng.uniform(-amount, amount) for _ in range(3)])


def cap(look, hairline, out=0.03, detail=6, relief=None):
    """Hair or cloth lying on the skull down to `hairline(phi) -> theta`, thin at its edge."""

    def shape(p):
        way = p.normalized()
        theta, phi = math.acos(max(-1, min(1, way.z))), math.atan2(way.x, -way.y)
        inside = hairline(phi) - theta
        lift = max(-0.16, min(1.0, inside * 7)) * out if inside > 0 else -0.16
        if relief and inside > 0:
            lift += relief(theta, phi) * min(1.0, inside * 5)
        return Vector((way.x * HEAD.x, way.y * HEAD.y, way.z * HEAD.z)) + way * lift

    return ball(look, shape=shape, detail=detail)


def rough(point, scale, seed=0.0):
    return noise.noise(point * scale + Vector((seed, seed * 1.7, -seed)))


def picker(seed):
    return random.Random(seed)
