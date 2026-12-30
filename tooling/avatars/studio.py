"""Camera, light and the three pictures of every avatar."""

import json
import math
import os

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

SIZE = (880, 960)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    chosen = bpy.context.preferences.addons['cycles'].preferences if 'cycles' in bpy.context.preferences.addons else None
    scene.render.engine = 'CYCLES'
    if chosen:
        chosen.compute_device_type = 'OPTIX'
        chosen.get_devices()
        for device in chosen.devices:
            device.use = device.type == 'OPTIX'
        scene.cycles.device = 'GPU'
    return scene


def light(name, at, size, power, colour=(1, 1, 1), to=(0, 0, -0.05)):
    lamp = bpy.data.lights.new(name, 'AREA')
    lamp.size, lamp.energy, lamp.color = size, power, colour
    thing = bpy.data.objects.new(name, lamp)
    bpy.context.collection.objects.link(thing)
    thing.location = at
    thing.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    return thing


def surround(scene):
    """Almost nothing to be lit by, but for metal and hair a studio to mirror: dark, with bands of light."""
    world = bpy.data.worlds.new('world')
    scene.world = world
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    out, plain = nodes['World Output'], nodes['Background']
    plain.inputs[0].default_value, plain.inputs[1].default_value = (0.62, 0.5, 0.5, 1), 0.16
    kind = lambda name: nodes.new(f'ShaderNode{name}')
    path, mix, room, place, apart, ramp = [kind(k) for k in ('LightPath', 'MixShader', 'Background', 'TexCoord', 'SeparateXYZ', 'ValToRGB')]
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0.0, (0.05, 0.03, 0.035, 1)
    stops[1].position, stops[1].color = 1.0, (0.55, 0.6, 0.7, 1)
    for at, bright in ((0.3, 0.03), (0.42, 0.35), (0.47, 0.6), (0.5, 0.05), (0.62, 0.03), (0.72, 0.5), (0.8, 0.6), (0.86, 0.1)):
        stops.new(at).color = (bright * 0.94, bright * 0.97, bright, 1)
    room.inputs[1].default_value = 1.0
    links.new(place.outputs['Generated'], apart.inputs['Vector'])
    scale = kind('MapRange')
    scale.inputs['From Min'].default_value = -1
    links.new(apart.outputs['Z'], scale.inputs['Value'])
    links.new(scale.outputs['Result'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], room.inputs['Color'])
    links.new(path.outputs['Is Glossy Ray'], mix.inputs['Fac'])
    links.new(plain.outputs[0], mix.inputs[1])
    links.new(room.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], out.inputs['Surface'])


def set_up(scene, centre=0.13, lens=95, away=9.3, below=0):
    """`below`: more picture under the chin, in pixels, at the same scale."""
    light('key', (2.3, -4.2, 3.4), 1.9, 430, (1.0, 0.95, 0.9))
    light('fill', (-3.8, -3.2, 0.8), 2.6, 42, (0.72, 0.84, 1.0))
    light('rim-left', (-3.6, 2.6, 1.2), 1.0, 190, (0.62, 0.8, 1.0))
    light('rim-right', (3.6, 2.4, 1.6), 1.0, 190, (0.75, 0.88, 1.0))
    light('top', (-0.6, -0.9, 4.0), 1.5, 80, (0.66, 0.82, 1.0))
    # Red from below and from the sides: it is what makes skin look alive in its shadows.
    light('warm-left', (-3.0, -1.0, -1.5), 1.6, 52, (1.0, 0.16, 0.09))
    light('warm-right', (3.0, -0.9, -1.9), 1.6, 50, (1.0, 0.16, 0.09))
    light('chin', (0, -3.0, -2.8), 1.6, 16, (1.0, 0.4, 0.32))
    surround(scene)
    lens_data = bpy.data.cameras.new('camera')
    lens_data.lens = lens
    lens_data.sensor_fit = 'HORIZONTAL'
    lens_data.sensor_width = 36 * SIZE[0] / SIZE[1]
    lens_data.shift_y = -below / 2 / SIZE[0]
    camera = bpy.data.objects.new('camera', lens_data)
    bpy.context.collection.objects.link(camera)
    camera.location = (0, -away, centre + 0.12)
    camera.rotation_euler = (Vector((0, 0, centre)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = camera
    render = scene.render
    render.resolution_x, render.resolution_y, render.resolution_percentage = SIZE[0], SIZE[1] + below, 100
    render.film_transparent = True
    render.image_settings.file_format = 'PNG'
    render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Filmic'
    scene.view_settings.look = 'High Contrast'
    scene.view_settings.exposure = 0.4


def take(scene, path, samples):
    scene.cycles.samples = samples
    scene.cycles.use_denoising = samples > 16
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def take_map(scene, path):
    """Red: how near to the camera. Green: where the white of an eye is seen."""

    def flat(name, is_eye):
        made = bpy.data.materials.new(name)
        made.use_nodes = True
        nodes, links = made.node_tree.nodes, made.node_tree.links
        nodes.clear()
        shine, out = nodes.new('ShaderNodeEmission'), nodes.new('ShaderNodeOutputMaterial')
        view, scale, join = nodes.new('ShaderNodeCameraData'), nodes.new('ShaderNodeMapRange'), nodes.new('ShaderNodeCombineRGB')
        middle = (scene.camera.location - Vector((0, 0, 0))).length
        scale.inputs['From Min'].default_value, scale.inputs['From Max'].default_value = middle + 0.9, middle - 1.35
        join.inputs['G'].default_value = 1 if is_eye else 0
        links.new(view.outputs['View Z Depth'], scale.inputs['Value'])
        links.new(scale.outputs['Result'], join.inputs['R'])
        links.new(join.outputs['Image'], shine.inputs['Color'])
        links.new(shine.outputs['Emission'], out.inputs['Surface'])
        return made

    rest, eye = flat('map-rest', False), flat('map-eye', True)
    for thing in bpy.data.objects:
        if thing.type in ('MESH', 'CURVE'):
            look = eye if thing.name.startswith('eye') else rest
            thing.data.materials.clear()
            thing.data.materials.append(look)
    scene.view_settings.view_transform = 'Raw'
    scene.view_settings.look = 'None'
    scene.view_settings.exposure = 0
    take(scene, path, 16)


def photograph(name, folder, samples=160, is_draft=False):
    scene = bpy.context.scene
    gaze = [thing for thing in bpy.data.objects if thing.name.startswith('gaze-')]
    take(scene, os.path.join(folder, f'{name}-full.png'), 72 if is_draft else samples)
    if is_draft:
        return
    for thing in gaze:
        thing.hide_render = True
    take(scene, os.path.join(folder, f'{name}-blank.png'), samples)
    eyes = {}
    for side in (-1, 1):
        ball = bpy.data.objects.get(f'eye{side}')
        if not ball:
            continue
        spot = world_to_camera_view(scene, scene.camera, ball.matrix_world.translation + Vector((0, -ball.scale.x, 0)))
        edge = world_to_camera_view(scene, scene.camera, ball.matrix_world.translation + Vector((ball.scale.x, -ball.scale.x, 0)))
        eyes['left' if side < 0 else 'right'] = [round(spot.x, 4), round(1 - spot.y, 4), round(edge.x - spot.x, 4)]
    with open(os.path.join(folder, f'{name}.json'), 'w', encoding='utf-8') as out:
        json.dump(eyes, out)
    take_map(scene, os.path.join(folder, f'{name}-map.png'))


def lean(by):
    """Tips the whole head to one side, in degrees."""
    # Blender only knows where the last things stand once it has looked at them.
    bpy.context.view_layer.update()
    turn = Matrix.Rotation(math.radians(by), 4, 'Y')
    for thing in bpy.data.objects:
        thing.matrix_world = turn @ thing.matrix_world
    bpy.context.view_layer.update()
