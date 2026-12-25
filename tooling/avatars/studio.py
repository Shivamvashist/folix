"""Camera, light and the three pictures of every avatar."""

import json
import math
import os

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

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


def set_up(scene, centre=0.13, lens=95, away=9.3, below=0):
    """`below`: more picture under the chin, in pixels, at the same scale."""
    light('key', (-2.6, -3.6, 3.0), 1.7, 330, (1.0, 0.95, 0.9))
    light('fill', (3.2, -3.4, 0.3), 3.2, 70, (0.86, 0.92, 1.0))
    light('rim-left', (-3.2, 2.4, 1.4), 1.2, 330, (0.92, 0.96, 1.0))
    light('rim-right', (3.2, 2.2, 1.8), 1.2, 430, (1.0, 0.95, 0.88))
    light('top', (0, 1.0, 4.0), 1.6, 120)
    light('chin', (0, -2.5, -2.6), 2.0, 26, (1.0, 0.9, 0.84))
    world = bpy.data.worlds.new('world')
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.52, 0.56, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.16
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
    scene.view_settings.look = 'Medium High Contrast'
    scene.view_settings.exposure = 0.35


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
    take(scene, os.path.join(folder, f'{name}-full.png'), 32 if is_draft else samples)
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
        spot = world_to_camera_view(scene, scene.camera, ball.location + Vector((0, -ball.scale.x, 0)))
        edge = world_to_camera_view(scene, scene.camera, ball.location + Vector((ball.scale.x, -ball.scale.x, 0)))
        eyes['left' if side < 0 else 'right'] = [round(spot.x, 4), round(1 - spot.y, 4), round(edge.x - spot.x, 4)]
    with open(os.path.join(folder, f'{name}.json'), 'w', encoding='utf-8') as out:
        json.dump(eyes, out)
    take_map(scene, os.path.join(folder, f'{name}-map.png'))


def degrees(value):
    return math.radians(value)
