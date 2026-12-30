"""What the characters wear: metal, glass and stones."""

import numpy as np

from looks import material
from sculpt import Clay, Shape, length, smooth_line


def polygon(points):
    """The distance to a flat outline in x and z, less than 0 inside."""
    points = np.asarray(points, float)
    after = np.roll(points, -1, 0)

    def measure(q):
        best, inside = np.full(len(q), 1e9), np.zeros(len(q), bool)
        for a, b in zip(points, after):
            e, w = b - a, q - a
            share = np.clip((w @ e) / max(e @ e, 1e-12), 0, 1)
            best = np.minimum(best, length(w - share[:, None] * e))
            above = (a[1] > q[:, 1]) != (b[1] > q[:, 1])
            inside ^= above & (q[:, 0] < (b[0] - a[0]) * (q[:, 1] - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
        return np.where(inside, -best, best)

    return measure


def round_line(points, count=48):
    points = np.asarray(points, float)
    line = smooth_line(np.vstack([points[-1], points, points[0], points[1]]), count + 20)
    at = np.linspace(0, len(points) + 2, count + 20)
    return line[(at >= 1) & (at < len(points) + 1)]


def silver(name='silver', tint='#e4e7ec', rough=0.12):
    return material(name, tint, rough=rough, metal=1)


def plate_shape(outline, holes, thick, at, turn, bend=0.0):
    """A flat outline with openings, as thick as asked for, with soft edges. `at` and `turn` put it in place."""
    edge, cuts = polygon(round_line(outline, 64)), [polygon(round_line(hole, 64)) for hole in holes]

    def measure(p):
        q = (p - at) @ turn
        flat = edge(q[:, [0, 2]])
        if cuts:
            flat = np.maximum(flat, -np.min([cut(q[:, [0, 2]]) for cut in cuts], 0))
        away = np.abs(q[:, 1] + bend * (1 - (q[:, 0] / 0.45) ** 2) * (1 - (q[:, 2] / 0.35) ** 2)) - thick
        soft = min(0.02, thick * 0.6)
        d = np.stack([flat + soft, away + soft], 1)
        return np.minimum(d.max(1), 0) + length(np.maximum(d, 0)) - soft

    return Shape(measure, at, np.abs(np.asarray(outline)).max() * 1.35)


def on_skin(head, inside, thick):
    """Something thin that lies on the skin wherever `inside(x, z)` is below 0."""

    def measure(p):
        d = np.stack([head.clay(p) - thick, inside(p[:, 0], p[:, 2])], 1) + 0.008
        return np.maximum(np.minimum(d.max(1), 0) + length(np.maximum(d, 0)) - 0.008, p[:, 1])

    return Clay(Shape(measure, (0, -0.9, 0), 1.2))


def tinted(low, high, eye_z=0.0, shine=0.16):
    """Coloured glass, darker towards the top."""
    made = material('glass', high, rough=0.04)
    nodes, links = made.node_tree.nodes, made.node_tree.links
    kind = lambda name: nodes.new(f'ShaderNode{name}')
    place, apart, scale, blend, clear, gloss, edge, mix = [kind(k) for k in ('NewGeometry', 'SeparateXYZ', 'MapRange', 'MixRGB', 'BsdfTransparent', 'BsdfGlossy', 'LayerWeight', 'MixShader')]
    from looks import srgb

    scale.inputs['From Min'].default_value, scale.inputs['From Max'].default_value = eye_z - 0.24, eye_z + 0.12
    blend.inputs['Color1'].default_value, blend.inputs['Color2'].default_value = srgb(low), srgb(high)
    gloss.inputs['Roughness'].default_value, edge.inputs['Blend'].default_value = 0.05, shine
    links.new(place.outputs['Position'], apart.inputs['Vector'])
    links.new(apart.outputs['Z'], scale.inputs['Value'])
    links.new(scale.outputs['Result'], blend.inputs['Fac'])
    links.new(blend.outputs['Color'], clear.inputs['Color'])
    links.new(edge.outputs['Fresnel'], mix.inputs['Fac'])
    links.new(clear.outputs[0], mix.inputs[1])
    links.new(gloss.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], nodes['Material Output'].inputs['Surface'])
    return made
