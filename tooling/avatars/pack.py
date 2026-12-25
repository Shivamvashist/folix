"""Crops the renders, writes them as WebP for the site, and the numbers that go with them.

python tooling/avatars/pack.py <folder with renders> apps/web/public/avatars packages/templates/src/cameo/avatar-data.ts
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

IRIS = {
    'shades': '#35211a', 'bucket': '#35211a',
    'quiff': '#5b3820', 'curls': '#3a2114', 'bun': '#3f5a3a', 'beanie': '#43301f', 'turban': '#33201a',
    'scarf': '#4b3017', 'silver': '#4c7396', 'bob': '#2b1a14', 'robot': '', 'cat': '#7fa04a',
}
MARGIN = 6


def spread(depth, alpha):
    """Carries the depth of the edge outwards, so nothing tears where the head ends."""
    grown = depth.copy()
    known = alpha.point(lambda value: 255 if value > 200 else 0)
    whole = Image.new('L', depth.size, 0)
    whole.paste(depth, mask=known)
    grown = whole
    for _ in range(14):
        wider = grown.filter(ImageFilter.MaxFilter(5))
        grown = Image.composite(depth, wider, known)
    return Image.composite(depth, grown.filter(ImageFilter.GaussianBlur(6)), known).filter(ImageFilter.GaussianBlur(4))


def main(source, target, data):
    target.mkdir(parents=True, exist_ok=True)
    rows = []
    for name, iris in IRIS.items():
        full = Image.open(source / f'{name}-full.png').convert('RGBA')
        blank = Image.open(source / f'{name}-blank.png').convert('RGBA')
        depth = Image.open(source / f'{name}-map.png').convert('RGBA')
        left, top, right, bottom = full.getchannel('A').point(lambda value: 255 if value > 8 else 0).getbbox()
        box = (max(0, left - MARGIN), max(0, top - MARGIN), min(full.width, right + MARGIN), min(full.height, bottom + MARGIN))
        near, eyes = depth.getchannel('R'), depth.getchannel('G')
        chart = Image.merge('RGB', (spread(near, full.getchannel('A')), eyes, ImageChops.constant(near, 0)))
        full.crop(box).save(target / f'{name}.webp', quality=84, method=6)
        blank.crop(box).save(target / f'{name}-blank.webp', quality=82, method=6)
        # Half the size is enough for numbers, and without loss: compression would fray the edges of the eyes.
        chart = chart.crop(box)
        chart.resize((chart.width // 2, chart.height // 2), Image.LANCZOS).save(target / f'{name}-map.webp', lossless=True, method=6)
        width, height = box[2] - box[0], box[3] - box[1]
        spots = json.loads((source / f'{name}.json').read_text(encoding='utf-8'))
        places = [
            [round((x * full.width - box[0]) / width, 4), round((y * full.height - box[1]) / height, 4), round(r * full.width / width, 4)]
            for x, y, r in (spots['left'], spots['right'])
        ]
        for place in places:
            # Where the visible white begins below the lid: a blink starts from there.
            column = [eyes.getpixel((round(place[0] * width + box[0]), y)) for y in range(eyes.height)]
            first = next((y for y, value in enumerate(column) if value > 127), round(place[1] * height + box[1]))
            place.append(round((first - box[1]) / height, 4))
        middle = round((full.width / 2 - box[0]) / width, 4)
        rows.append(f"  {name}: {{ width: {width}, height: {height}, middle: {middle}, eyes: {json.dumps(places)}, iris: '{iris}' }},")
    data.write_text(
        '/** Written by tooling/avatars/pack.py together with the pictures in apps/web/public/avatars. */\n'
        "import type { AvatarId } from '@folix/schema';\n\n"
        'type Eye = readonly [across: number, down: number, radius: number, lid: number];\n\n'
        'export type AvatarData = {\n'
        '  /** The size of the picture. All were taken from the same distance, so they compare. */\n'
        '  width: number;\n  height: number;\n'
        '  /** Where the middle of the face is, as a share of the width. */\n  middle: number;\n'
        '  /** Each eye: how far across, how far down, its radius as a share of the width, and where its lid ends. */\n'
        '  eyes: readonly [Eye, Eye];\n'
        '  /** Empty for eyes that are only a pupil. */\n  iris: string;\n};\n\n'
        'export const AVATARS: Record<AvatarId, AvatarData> = {\n' + '\n'.join(rows) + '\n};\n',
        encoding='utf-8', newline='\n',
    )


if __name__ == '__main__':
    main(*(Path(word) for word in sys.argv[1:4]))
