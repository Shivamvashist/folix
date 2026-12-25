"""Two portraits of Folix's founder, modelled with their own photos as the reference."""

import math

import bpy
from mathutils import Vector

from clay import cap, dress, lock, material, on_head, picker, scalp, srgb, tousle
from face import build_face
from people import avatar, sweep

HAIR = '#17110f'
FACE = {
    'skin': '#cc8a60', 'iris': '#35211a', 'mouth': 0, 'jaw': 0.36, 'cheek': 0.02,
    'nose': (0.12, 0.15, 0.108), 'chisel': 1, 'calm': 9, 'grain': 0.015,
}
#: Room under the chin for a neck and shoulders, in pixels.
BELOW = 140
#: How far the shoulders are lifted towards the chin.
LIFT = 0.13


def brows(look, spec, rng, lift=0.0, arch=0.06):
    """Hair by hair: thick over the nose, a clean point at the temple."""
    eye_x, eye_z, eye_r = spec['eye']
    for side in (-1, 1):
        for row in range(3):
            for index in range(15):
                at = index / 14
                height = 0.075 * min(1, 0.45 + at * 3.2) * (1 - at) ** 0.55 + 0.01
                x = side * (eye_x - eye_r * 1.0 + at * eye_r * 2.25)
                z = eye_z + eye_r * 1.55 + lift + arch * math.sin(at * math.pi * 0.72) + (row - 1) * height * 0.42
                reach = 0.085 * (1.1 - 0.35 * at)
                start = on_head(x, z, 0.018, spec)
                end = on_head(x + side * reach, z + (0.035 * (1 - at) - 0.035 * at), 0.026, spec) + tousle(rng, 0.004)
                lock([start, (start + end) / 2 + Vector((0, -0.012, 0)), end], [0.02, 0.023, 0.003], look)


def printed(name, ground, ink):
    """Dark cloth with a loose brushed print."""
    made = material(name, ground, rough=0.85, bump=0.2)
    nodes, links = made.node_tree.nodes, made.node_tree.links
    place, shape = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeMapping')
    shape.inputs['Scale'].default_value = (2.2, 2.2, 9)
    shape.inputs['Rotation'].default_value = (0.3, 0.5, 0)
    grain, cut, mix = nodes.new('ShaderNodeTexNoise'), nodes.new('ShaderNodeValToRGB'), nodes.new('ShaderNodeMixRGB')
    grain.inputs['Scale'].default_value, grain.inputs['Detail'].default_value = 2.4, 5
    cut.color_ramp.elements[0].position, cut.color_ramp.elements[1].position = 0.56, 0.6
    mix.inputs['Color1'].default_value, mix.inputs['Color2'].default_value = srgb(ground), srgb(ink)
    links.new(place.outputs['Object'], shape.inputs['Vector'])
    links.new(shape.outputs['Vector'], grain.inputs['Vector'])
    links.new(grain.outputs['Fac'], cut.inputs['Fac'])
    links.new(cut.outputs['Color'], mix.inputs['Fac'])
    links.new(mix.outputs['Color'], made.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    return made


def shoulders(spec, cloth, ribbed=True):
    """A neck and the top of a shirt, rounded off below like a figure on a shelf."""
    skin = material('neck', spec['skin'], rough=0.46, skin=0.11, bump=0.05)
    neck = ((0.38, -0.6), (0.37, -0.9), (0.365, -1.2), (0.4, -1.38), (0.5, -1.5), (0.6, -1.58))
    lathe(skin, [(lambda phi, r=r, z=z: (r, z + LIFT)) for r, z in neck], 'neck', thick=0.03)
    shirt = ((0.5, -1.4), (0.56, -1.42), (0.68, -1.5), (0.86, -1.6), (1.0, -1.74), (1.05, -1.9), (0.98, -2.03), (0.7, -2.1), (0.001, -2.12))
    dip = lambda phi, r: 0.13 * max(0, math.cos(phi)) ** 2 * max(0, 1 - (r - 0.5) / 0.4)
    lathe(cloth, [(lambda phi, r=r, z=z: (r * (1 + 0.1 * math.sin(phi) ** 2), z + LIFT - dip(phi, r))) for r, z in shirt], 'shirt', thick=0.04)
    if ribbed:
        for row in range(3):
            r = 0.5 + row * 0.028
            ring = [math.tau * step / 40 + math.pi for step in range(42)]
            lock([Vector((math.sin(a) * r * (1 + 0.1 * math.sin(a) ** 2), -math.cos(a) * r, LIFT - 1.375 - row * 0.012 - dip(a, 0.5))) for a in ring], [0.026] * 42, cloth)


def chain(look, wide=0.66, count=58, size=0.052):
    """Heavy flat links that lie on the shirt, lower in front."""
    def spot(a):
        front = max(0, math.cos(a)) ** 1.5
        return Vector((math.sin(a) * wide * (1.06 - 0.05 * front), -math.cos(a) * wide - 0.14 * front - 0.02, LIFT - 1.395 - 0.2 * front))

    for index in range(count):
        a = math.tau * index / count
        here, ahead = spot(a), spot(a + 0.02)
        way = (ahead - here).normalized()
        out = Vector((math.sin(a), -math.cos(a), 0.75)).normalized()
        up = way.cross(out).normalized()
        out = up.cross(way).normalized()
        lean = 0.45
        points = []
        for step in range(14):
            t = math.tau * step / 12
            along, across = math.cos(t) * size * 1.25, math.sin(t) * size * 0.86
            points.append(here + way * (along + across * lean) + up * across + out * 0.012 * math.sin(t))
        lock(points, [0.019] * 14, look)


def thin_moustache(look, spec, rng):
    """Short hairs over the lip, sparse in the middle and longer towards the ends."""
    for side in (-1, 1):
        for index in range(13):
            at = index / 12
            x, z = side * (0.02 + 0.235 * at), -0.362 - 0.05 * at**1.8
            start = on_head(x, z, 0.004, spec)
            end = on_head(x + side * (0.03 + 0.03 * at), z - 0.07 + 0.012 * at, 0.018, spec) + tousle(rng, 0.006)
            middle = (start + end) / 2 + Vector((0, -0.012, 0.002))
            thick = 0.026 * (0.7 + 0.4 * math.sin(at * math.pi))
            lock([start, middle, end], [thick, thick, thick * 0.15], look)


def lips(spec, at=-0.52, half=0.215):
    """Two lips with a real outline: a soft bow above, fuller below, and corners a little raised."""
    skin = material('lips', '#9c5540', rough=0.5, skin=0.1, coat=0.06, bump=0.03)
    bell = lambda u, width: math.exp(-((u / width) ** 2))
    rise = lambda u: 0.02 * u * u + 0.007 * u - 0.006 * bell(u, 0.2)
    upper = lambda u: at + rise(u) + 0.05 * (1 - abs(u) ** 2.2) ** 0.8 - 0.011 * bell(u, 0.17)
    lower = lambda u: at + rise(u) - 0.078 * (1 - abs(u) ** 2.6) ** 0.75
    across, down = 40, 12
    for edge, full in ((upper, 0.036), (lower, 0.052)):
        points, faces = [], []
        for column in range(across + 1):
            u = -1 + 2 * column / across
            line = at + rise(u)
            for row in range(down + 1):
                t = row / down
                # Fullest near the line where the lips meet, and gone at the outline.
                swell = math.sin(math.pi * min(1, 0.12 + 0.88 * (1 - t) ** 0.8)) ** 0.75 if t < 1 else 0
                out = full * swell * (1 - abs(u) ** 3) - 0.012 * t**4 - 0.006 * (1 - t) ** 6
                points.append(on_head(half * u, line + (edge(u) - line) * t, out, spec))
        for column in range(across):
            for row in range(down):
                a = column * (down + 1) + row
                faces.append((a, a + 1, a + down + 2, a + down + 1))
        mesh = bpy.data.meshes.new('lip')
        mesh.from_pydata(points, [], faces)
        thing = bpy.data.objects.new('lip', mesh)
        bpy.context.collection.objects.link(thing)
        fine = thing.modifiers.new('fine', 'SUBSURF')
        fine.levels = fine.render_levels = 1
        dress(thing, skin)
    seam = [on_head(half * u * 0.97, at + rise(u), 0.004, spec) for u in [step / 8 - 1 for step in range(17)]]
    lock(seam, [0.002] + [0.0065] * 15 + [0.002], material('seam', '#4a211b', rough=0.7))


def round_off(corners, times=3, cut=0.2):
    """A polygon with its corners cut off again and again."""
    for _ in range(times):
        rounder = []
        for index, (x, z) in enumerate(corners):
            nx, nz = corners[(index + 1) % len(corners)]
            rounder += [(x + (nx - x) * cut, z + (nz - z) * cut), (x + (nx - x) * (1 - cut), z + (nz - z) * (1 - cut))]
        corners = rounder
    return corners


#: One lens, seen from the front, from the nose outwards: slim, straight on top, swept up at the end.
LENS = ((-0.31, 0.1), (-0.2, 0.155), (0.37, 0.2), (0.4, 0.09), (0.27, -0.15), (-0.17, -0.165), (-0.3, -0.04))


def sunglasses(spec):
    """Slim, angular shades: a flat black frame, dark glass and a bar of silver at the hinge."""
    frame = material('frame', '#0a0a0c', rough=0.3, coat=0.5)
    lens = material('lens', '#050608', rough=0.05, coat=1)
    silver = material('silver', '#d9dce0', rough=0.18, metal=1)
    eye_x, eye_z, eye_r = spec['eye']
    y = on_head(eye_x, eye_z, 0, spec).y - eye_r * 0.86
    outline = round_off(LENS)
    for side in (-1, 1):
        at = Vector((side * (eye_x + 0.005), y, eye_z))
        # Wrapped around the face: the outer end sits further back.
        bend = lambda x: 0.05 * (x + 0.31) + 0.22 * max(0, x + 0.05) ** 2
        place = lambda x, z, out=0.0: at + Vector((side * x, bend(x) - out, z))
        rim = [place(x, z) for x, z in outline]
        points, faces = [place(0.03, 0.0, 0.05)], []
        for k in (0.5, 0.85, 1.0):
            points += [place(0.03 + (x - 0.03) * k, z * k, 0.05 * (1 - k**2)) for x, z in outline]
        count = len(outline)
        faces += [(0, 1 + i, 1 + (i + 1) % count) for i in range(count)]
        for row in range(2):
            a, b = 1 + row * count, 1 + (row + 1) * count
            faces += [(a + i, b + i, b + (i + 1) % count, a + (i + 1) % count) for i in range(count)]
        mesh = bpy.data.meshes.new('lens')
        mesh.from_pydata(points, [], faces)
        glass = bpy.data.objects.new('lens', mesh)
        bpy.context.collection.objects.link(glass)
        body = glass.modifiers.new('body', 'SOLIDIFY')
        body.thickness, body.offset = 0.03, 0
        dress(glass, lens)
        lock(rim + rim[:3], [0.03] * (count + 3), frame)
        lock([place(-0.24, 0.135, 0.004), place(0.05, 0.178, 0.006), place(0.38, 0.19, 0.004)], [0.034, 0.042, 0.046], frame)
        hinge = place(0.4, 0.15)
        back = Vector((side * 1.0, 0.05, eye_z + 0.1))
        lock([hinge, hinge + Vector((side * 0.05, 0.12, 0)), back], [0.052, 0.056, 0.05], frame)
        for bar in (0, 1):
            spot = place(0.345 + bar * 0.03, 0.155, 0.045)
            lock([spot + Vector((0, 0, 0.022)), spot - Vector((0, 0, 0.022))], [0.0095] * 2, silver)
    lock([Vector((-(eye_x - 0.3), y - 0.005, eye_z + 0.1)), Vector((0, y - 0.05, eye_z + 0.13)), Vector((eye_x - 0.3, y - 0.005, eye_z + 0.1))], [0.032] * 3, frame)


def fade(spec, colour):
    """Clipped sides: hair above, skin below, nothing in between to see where one ends."""
    made = material('fade', colour, rough=0.95, bump=0.3)
    nodes, links = made.node_tree.nodes, made.node_tree.links
    place, apart, ramp, mix = nodes.new('ShaderNodeNewGeometry'), nodes.new('ShaderNodeSeparateXYZ'), nodes.new('ShaderNodeMapRange'), nodes.new('ShaderNodeMixRGB')
    ramp.inputs['From Min'].default_value, ramp.inputs['From Max'].default_value = -0.02, 0.3
    mix.inputs['Color1'].default_value, mix.inputs['Color2'].default_value = srgb(spec['skin']), srgb(colour)
    links.new(place.outputs['Position'], apart.inputs['Vector'])
    links.new(apart.outputs['Z'], ramp.inputs['Value'])
    links.new(ramp.outputs['Result'], mix.inputs['Fac'])
    links.new(mix.outputs['Color'], nodes['Principled BSDF'].inputs['Base Color'])
    return made


@avatar
def shades():
    rng = picker(12)
    spec = {**FACE, 'eye': (0.345, 0.05, 0.2), 'open': 0.5}
    build_face(spec)
    lips(spec)
    hair = material('hair', HAIR, rough=0.4, coat=0.16)
    brows(hair, spec, rng, lift=0.045)
    cap(fade(spec, HAIR), lambda phi: 0.86 + 0.78 * min(1, abs(phi) / 1.5) ** 2.4, out=0.022, detail=7)
    crown = lambda phi: 0.76 + 0.3 * min(1, abs(phi) / 1.3) ** 2
    cap(hair, crown, out=0.13, detail=6)
    # A textured top: pointed clumps that stand up, lean forward and never agree.
    golden = math.pi * (3 - math.sqrt(5))
    for index in range(170):
        theta = math.acos(1 - 0.52 * (index + 0.5) / 170)
        phi = (index * golden + math.pi) % math.tau - math.pi
        if theta > crown(phi):
            continue
        root = scalp(theta, phi, 0.05)
        turn = rng.uniform(-0.55, 0.65)
        aside = math.sin(theta) * math.sin(phi)
        way = Vector((aside * 0.5 + turn, -0.42 * math.cos(phi), 1.05 - abs(aside) * 0.55)).normalized()
        long = rng.uniform(0.36, 0.52) * (1 - 0.6 * abs(aside))
        curl = Vector((turn * 0.42 + 0.06, -0.14, -0.2 - 0.12 * abs(aside)))
        points = [root + way * long * k + curl * k**2.2 + tousle(rng, 0.012) for k in (0, 0.25, 0.5, 0.75, 1)]
        width = rng.uniform(0.072, 0.105)
        lock(points, [width * k for k in (0.85, 1.05, 0.95, 0.62, 0.03)], hair)
    # The fringe: broken up, a few ends over the forehead.
    for index in range(19):
        phi = -1.02 + index * 0.113
        root = scalp(0.74 + 0.12 * abs(phi), phi, 0.12)
        lean = (0.2 if index % 3 else -0.13) + rng.uniform(-0.05, 0.05)
        fall = rng.uniform(0.2, 0.36)
        points = [root + Vector((lean * k, -0.15 * math.sin(k * math.pi * 0.75), 0.12 * math.sin(k * math.pi) - fall * k**1.5)) for k in (0, 0.25, 0.5, 0.75, 1)]
        lock(points, [0.066, 0.092, 0.082, 0.052, 0.003], hair)
    # Down past the temples, shorter with every row.
    for side in (-1, 1):
        for row in range(3):
            for index in range(8):
                phi = side * (1.0 + index * 0.2)
                start = scalp(0.92 + row * 0.13, phi, 0.05 - row * 0.012)
                end = scalp(1.12 + row * 0.12, phi + side * 0.06, 0.05 - row * 0.014)
                lock([start, (start + end) * 0.51, end], [0.06, 0.062 - row * 0.012, 0.004], hair)
    thin_moustache(hair, spec, rng)
    sunglasses(spec)
    shoulders(spec, material('tee', '#174f9f', rough=0.8, bump=0.2))
    chain(material('chain', '#e3e6ea', rough=0.16, metal=1))


def lathe(look, profile, name, thick=0.05, sides=128):
    """A surface turned around the head: `profile` lists functions `phi -> (radius, height)`."""
    points, faces = [], []
    for ring in profile:
        for step in range(sides):
            phi = math.tau * step / sides
            radius, height = ring(phi)
            points.append((math.sin(phi) * radius, -math.cos(phi) * radius * 0.98, height))
    for row in range(len(profile) - 1):
        for step in range(sides):
            after = (step + 1) % sides
            faces.append((row * sides + step, row * sides + after, (row + 1) * sides + after, (row + 1) * sides + step))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(thing)
    body = thing.modifiers.new('body', 'SOLIDIFY')
    body.thickness, body.offset = thick, 0
    fine = thing.modifiers.new('fine', 'SUBSURF')
    fine.levels = fine.render_levels = 1
    return dress(thing, look)


CROWN = ((0.0, 1.27), (0.4, 1.27), (0.7, 1.24), (0.83, 1.17), (0.9, 1.02), (0.96, 0.82), (1.0, 0.62), (1.02, 0.55))


def stitch(look, word, size, height):
    """A word sewn onto the front of the crown."""
    bpy.ops.object.text_add()
    text = bpy.context.object
    text.data.body, text.data.size = word, size
    text.data.align_x, text.data.align_y = 'CENTER', 'CENTER'
    text.data.extrude, text.data.bevel_depth = 0.008, 0.006
    text.data.offset = 0.008
    text.data.resolution_u = 6
    bpy.ops.object.convert(target='MESH')
    for point in text.data.vertices:
        x, y, out = point.co
        z = height + y * 0.98
        radius = 0.96 + (0.82 - z) * 0.25 + 0.034 + out
        phi = x / 0.96
        point.co = Vector((math.sin(phi) * radius, -math.cos(phi) * radius * 0.98, z))
    dress(text, look, smooth=False)


@avatar
def bucket():
    rng = picker(21)
    spec = {**FACE, 'eye': (0.34, -0.02, 0.19), 'open': 0.5, 'lid_tilt': 0.1}
    build_face(spec)
    lips(spec)
    hair = material('hair', HAIR, rough=0.45, coat=0.1)
    cap(hair, lambda phi: 0.75 + 0.85 * min(1, abs(phi) / 1.45) ** 2.2, out=0.05, detail=7)
    brows(hair, spec, rng, lift=-0.015, arch=0.05)
    cloth = material('cloth', '#312a3a', rough=0.85, bump=0.35)

    def brim(at):
        def ring(phi):
            aside = math.sin(phi) ** 2
            behind = max(0.0, -math.cos(phi))
            wave = 0.035 * math.sin(phi * 3 + 0.8) * at
            drop = -0.1 + 0.62 * aside + 0.5 * behind**2
            groove = 0.009 * math.sin(at * math.pi * 12)
            return 1.02 + (0.47 - 0.1 * aside) * at + groove, 0.55 - drop * at**1.25 + wave

        return ring

    profile = [(lambda phi, r=r, z=z: (max(r, 0.001), z)) for r, z in CROWN]
    lathe(cloth, profile + [brim(step / 14) for step in range(1, 15)], 'hat')
    seam = material('seam', '#2a2433', rough=0.8)
    lock([Vector((math.sin(a) * 1.045, -math.cos(a) * 1.025, 0.57)) for a in [math.pi + math.tau * s / 32 for s in range(34)]], [0.02] * 34, seam)
    edge = [brim(1.0)(math.pi + math.tau * s / 48) + (math.pi + math.tau * s / 48,) for s in range(50)]
    lock([Vector((math.sin(a) * r, -math.cos(a) * r * 0.98, z)) for r, z, a in edge], [0.034] * 50, cloth)
    stitch(material('thread', '#efeaf4', rough=0.7), 'folix', 0.27, 0.86)

    # A loose fringe that escapes from under the hat.
    for index in range(26):
        at = index / 25
        x = -0.66 + 1.32 * at
        z = 0.63 - 0.2 * abs(at - 0.5)
        lean = 0.13 * math.sin(index * 1.9) + (0.09 if at > 0.42 else -0.07)
        fall = 0.155 + 0.05 * math.sin(index * 2.7)
        points = [on_head(max(-0.86, min(0.86, x + lean * k**1.4)), z - fall * k, 0.05 + 0.05 * math.sin(k * math.pi), spec) + tousle(rng, 0.008) for k in (0, 0.25, 0.5, 0.75, 1)]
        lock(points, [0.055, 0.062, 0.052, 0.034, 0.004], hair)
    for side in (-1, 1):
        for row in range(4):
            start = scalp(1.12, side * (1.08 + row * 0.11), 0.05)
            lock([start, start + Vector((side * 0.05, -0.03, -0.16)), start + Vector((side * 0.03, -0.02, -0.36 + row * 0.03))], [0.05, 0.055, 0.008], hair)
    whiskers = material('moustache', HAIR, rough=0.6)
    thin_moustache(whiskers, spec, rng)
    shoulders(spec, printed('shirt', '#17161a', '#a9a3a0'), ribbed=False)
    chain(material('chain', '#e3e6ea', rough=0.16, metal=1), wide=0.6, count=74, size=0.036)


shades.below = bucket.below = BELOW
