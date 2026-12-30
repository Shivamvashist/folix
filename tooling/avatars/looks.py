"""What things are made of, and a few plain shapes."""

import math

import bpy
import numpy as np
from mathutils import Vector


def srgb(value):
    """'#rrggbb' to the linear colour Blender works in."""
    parts = [int(value[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in parts], 1)


def colour(value):
    return np.array(srgb(value)[:3])


def material(name, tint, rough=0.5, coat=0.0, metal=0.0, glow=0.0, bump=0.0, grain=55, clear=0.0, sheen=0.0, soft=0.0, spec=0.5):
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    shader = nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = srgb(tint)
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Clearcoat'].default_value = coat
    shader.inputs['Clearcoat Roughness'].default_value = 0.06
    shader.inputs['Specular'].default_value = spec
    shader.inputs['Transmission'].default_value = clear
    shader.inputs['Sheen'].default_value = sheen
    if soft:
        shader.inputs['Subsurface'].default_value = soft
        shader.inputs['Subsurface Radius'].default_value = (0.2, 0.09, 0.06)
        shader.inputs['Subsurface Color'].default_value = srgb(tint)
    if glow:
        shader.inputs['Emission'].default_value = srgb(tint)
        shader.inputs['Emission Strength'].default_value = glow
    if bump:
        relief(made, bump, grain)
    return made


def relief(made, bump, grain, detail=3):
    nodes, links = made.node_tree.nodes, made.node_tree.links
    place, noise, dent = [nodes.new(f'ShaderNode{kind}') for kind in ('TexCoord', 'TexNoise', 'Bump')]
    noise.inputs['Scale'].default_value, noise.inputs['Detail'].default_value = grain, detail
    dent.inputs['Strength'].default_value, dent.inputs['Distance'].default_value = bump, 0.02
    links.new(place.outputs['Object'], noise.inputs['Vector'])
    links.new(noise.outputs['Fac'], dent.inputs['Height'])
    links.new(dent.outputs['Normal'], nodes['Principled BSDF'].inputs['Normal'])


def painted(name, rough=0.42, soft=0.42, bump=0.05, grain=150, coat=0.0):
    """Takes its colour from the points of a mesh. Where they say so it is wet, as on lips."""
    made = material(name, '#ffffff', rough=rough, bump=bump, grain=grain, coat=coat)
    nodes, links = made.node_tree.nodes, made.node_tree.links
    shader, paint, wet = nodes['Principled BSDF'], nodes.new('ShaderNodeVertexColor'), nodes.new('ShaderNodeMapRange')
    paint.layer_name = 'paint'
    wet.inputs['To Min'].default_value, wet.inputs['To Max'].default_value = rough, 0.13
    links.new(paint.outputs['Color'], shader.inputs['Base Color'])
    links.new(paint.outputs['Alpha'], wet.inputs['Value'])
    links.new(wet.outputs['Result'], shader.inputs['Roughness'])
    if soft:
        links.new(paint.outputs['Color'], shader.inputs['Subsurface Color'])
        shader.inputs['Subsurface'].default_value = soft
        shader.inputs['Subsurface Radius'].default_value = (0.13, 0.036, 0.018)
    return made


def dress(thing, look, smooth=True):
    thing.data.materials.clear()
    thing.data.materials.append(look)
    if smooth and thing.type == 'MESH':
        thing.data.polygons.foreach_set('use_smooth', [True] * len(thing.data.polygons))
        thing.data.update()
    return thing


def ball(look, at=(0, 0, 0), size=1.0, detail=5, turn=(0, 0, 0)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1)
    thing = bpy.context.object
    thing.scale = (size, size, size) if np.isscalar(size) else tuple(size)
    thing.location, thing.rotation_euler = tuple(at), turn
    return dress(thing, look)


def wire(points, radii, look, sides=4, is_round=False):
    """A bent rod through `points`, thick or thin by `radii`. A round one ends where it began."""
    curve = bpy.data.curves.new('wire', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth, curve.bevel_resolution, curve.resolution_u = 1.0, sides, 8
    curve.use_fill_caps = True
    line = curve.splines.new('NURBS')
    line.points.add(len(points) - 1)
    radii = [radii] * len(points) if np.isscalar(radii) else radii
    for spot, place, radius in zip(line.points, points, radii):
        spot.co, spot.radius = (*[float(v) for v in place], 1), float(radius)
    line.order_u = 4
    line.use_cyclic_u, line.use_endpoint_u = is_round, not is_round
    thing = bpy.data.objects.new('wire', curve)
    bpy.context.collection.objects.link(thing)
    curve.materials.append(look)
    return thing


def hoop(look, at, radius, thick, turn=0.0, tall=1.0, lean=0.0):
    """A ring that hangs: `turn` is where it faces, `lean` how far it hangs out."""
    points = []
    for a in [math.tau * step / 20 for step in range(20)]:
        x, z = math.cos(a) * radius, math.sin(a) * radius * tall
        points.append(Vector(at) + Vector((x * math.cos(turn) + z * lean, x * math.sin(turn), z)))
    return wire(points, thick, look, is_round=True)
