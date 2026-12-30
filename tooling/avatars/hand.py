"""The small hand of the Kiln template: one strip of pictures, from open to closed.

blender -b -P tooling/avatars/hand.py -- <folder> [--draft]
python tooling/avatars/hand.py pack <folder> apps/web/public/images/hand.webp
"""

import math
import os
import sys

FRAMES = 8
SIDE = 200


def bend(base, spread, lengths, turns):
    """A finger from its knuckle to its tip: every joint folds it further away from us."""
    import numpy as np

    at, angle, places = np.array(base, float), 0.0, [np.array(base, float)]
    for length, turn in zip(lengths, turns):
        angle += turn
        # The spread closes as the finger folds.
        aside = spread * math.cos(min(angle, math.pi / 2))
        at = at + length * np.array([math.sin(aside) * math.cos(angle), math.sin(angle), math.cos(aside) * math.cos(angle)])
        places.append(at)
    return places


def hand(curl):
    """`curl` is 0 for a flat hand and 1 for a fist."""
    import numpy as np

    from looks import material
    from sculpt import Clay, Shape, ellipsoid, model, to_mesh, tube, turned

    skin = material('ceramic', '#d99c74', rough=0.4, spec=0.5, soft=0.35, coat=0.25)
    palm = Clay(ellipsoid((0.0, 0.03, -0.1), (0.41, 0.17, 0.42)))
    palm.add(ellipsoid((0.03, 0.0, 0.16), (0.42, 0.15, 0.2)), 0.12)
    palm.add(ellipsoid((-0.26, 0.09, -0.2), (0.2, 0.17, 0.28), turned(y=-0.35)), 0.12)
    palm.add(tube([(0.0, 0.03, -0.42, 0.27), (0.0, 0.04, -0.78, 0.235)], 6, flat=(np.array([0, 1.0, 0]), 0.78)), 0.12)
    fingers = [
        ((-0.31, 0.0, 0.24), -0.16, (0.31, 0.22, 0.15), 0.142, 0.0),
        ((-0.1, -0.015, 0.31), -0.045, (0.35, 0.25, 0.16), 0.147, 0.03),
        ((0.105, -0.01, 0.28), 0.07, (0.33, 0.23, 0.155), 0.141, 0.06),
        ((0.315, 0.01, 0.17), 0.2, (0.25, 0.18, 0.13), 0.124, 0.1),
    ]
    for base, spread, lengths, thick, late in fingers:
        share = min(1.0, max(0.0, curl * (1 + late)))
        turns = (0.1 + share * 1.32, 0.16 + share * 1.5, 0.1 + share * 1.0)
        line = bend(base, spread * (1 - share * 0.75), lengths, turns)
        finger = Clay(tube([(*line[0], thick * 1.0), (*line[1], thick * 0.99)], 8))
        finger.add(tube([(*line[1], thick * 0.99), (*line[2], thick * 0.93)], 8), 0.012)
        finger.add(tube([(*line[2], thick * 0.93), (*line[3], thick * 0.84)], 8), 0.012)
        palm.add(Shape(finger, line[1], 1.0), 0.045)
        # The knuckle stands out once the finger folds.
        knuckle = np.array(base) + [0, -0.035 - 0.035 * share, 0.02]
        palm.add(ellipsoid(knuckle, (thick * 0.86, 0.1, thick * 0.9)), 0.07)
        for joint in line[1:3]:
            if share < 0.5:
                palm.cut(tube([(joint[0] - 0.05, joint[1] - thick * 1.06, joint[2], 0.004), (joint[0], joint[1] - thick * 1.1, joint[2] - 0.006, 0.006), (joint[0] + 0.05, joint[1] - thick * 1.06, joint[2], 0.004)], 5), 0.025)
    # The thumb swings from the side to the front of the fist.
    side = 1 - curl
    thumb = [
        (-0.3, 0.06, -0.26, 0.17),
        (-0.47 - 0.07 * side, 0.1 + 0.08 * curl, -0.06 - 0.03 * side, 0.158),
        (-0.52 - 0.2 * side + 0.06 * curl, 0.14 + 0.2 * curl, 0.14 - 0.02 * side, 0.144),
        (-0.44 - 0.4 * side + 0.05 * curl, 0.13 + 0.32 * curl, 0.32 - 0.02 * side, 0.12),
    ]
    palm.add(tube(thumb, 18), 0.07)
    model('hand', palm, skin, box=((-1.2, -0.6, -1.0), (0.9, 1.0, 1.4)))

    cuff = Clay(tube([(0, 0.04, -0.72, 0.3), (0, 0.04, -0.98, 0.315)], 6, flat=(np.array([0, 1.0, 0]), 0.86)))
    # Its edge is turned over.
    cuff.add(tube([(math.sin(a) * 0.27, 0.04 - math.cos(a) * 0.225, -0.7, 0.062) for a in np.arange(25) / 24 * math.tau], 60), 0.02)
    places, faces = cuff.cast(low=(-0.6, -0.6, -1.4), high=(0.6, 0.7, -0.3))
    around = np.arctan2(places[:, 0], -places[:, 1])
    places = places + cuff.normal(places) * (np.abs(np.sin(around * 17)) ** 0.7 * 0.026 - 0.01)[:, None]
    to_mesh('cuff', places, faces, material('wool', '#2b2f3a', rough=0.95, sheen=1, spec=0.15))


def main(folder, is_draft):
    import bpy

    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import sculpt
    import studio

    sculpt.FINE = 0.022 if is_draft else 0.013
    os.makedirs(folder, exist_ok=True)
    for frame in range(0, FRAMES, 3 if is_draft else 1):
        scene = studio.clear()
        hand(frame / (FRAMES - 1))
        # Seen a little from above and from the thumb, so that a fold is seen as one.
        studio.set_up(scene, centre=0.12, away=9.3)
        turn = studio.Matrix.Rotation(math.radians(16), 4, 'X') @ studio.Matrix.Rotation(math.radians(-14), 4, 'Z')
        for thing in bpy.data.objects:
            if thing.type == 'MESH':
                thing.matrix_world = turn @ thing.matrix_world
        scene.render.resolution_percentage = 60
        studio.take(scene, os.path.join(folder, f'hand-{frame}.png'), 48 if is_draft else 128)
        print('DONE', frame)


def pack(folder, target):
    from PIL import Image

    frames = [Image.open(os.path.join(folder, f'hand-{frame}.png')).convert('RGBA') for frame in range(FRAMES)]
    boxes = [image.getbbox() for image in frames]
    left, top = min(b[0] for b in boxes), min(b[1] for b in boxes)
    right, bottom = max(b[2] for b in boxes), max(b[3] for b in boxes)
    size = max(right - left, bottom - top) + 8
    x, y = (left + right - size) // 2, (top + bottom - size) // 2
    strip = Image.new('RGBA', (SIDE * FRAMES, SIDE))
    for index, image in enumerate(frames):
        strip.paste(image.crop((x, y, x + size, y + size)).resize((SIDE, SIDE), Image.LANCZOS), (index * SIDE, 0))
    os.makedirs(os.path.dirname(target), exist_ok=True)
    strip.save(target, quality=86, method=6)


if __name__ == '__main__':
    if '--' in sys.argv:
        words = sys.argv[sys.argv.index('--') + 1 :]
        main(words[0], '--draft' in words)
    else:
        pack(*sys.argv[2:4])
