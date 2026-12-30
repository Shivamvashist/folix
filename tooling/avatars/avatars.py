"""Models and photographs the avatars of the Cameo template.

blender -b -P tooling/avatars/avatars.py -- <folder> [--draft] [name ...]
"""

import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import sculpt  # noqa: E402
import studio  # noqa: E402
import cast_beards  # noqa: E402, F401
import cast_grillz  # noqa: E402, F401
import cast_loud  # noqa: E402, F401
from roster import PEOPLE  # noqa: E402


if __name__ == '__main__':
    words = sys.argv[sys.argv.index('--') + 1 :]
    is_draft = '--draft' in words
    folder, *names = [word for word in words if not word.startswith('--')]
    os.makedirs(folder, exist_ok=True)
    if is_draft:
        sculpt.FINE = float(os.environ.get('FINE', 0.021))
    for name in names or PEOPLE:
        began = time.time()
        scene = studio.clear()
        PEOPLE[name]()
        studio.lean(getattr(PEOPLE[name], 'lean', 0))
        built = time.time()
        studio.set_up(scene, below=getattr(PEOPLE[name], 'below', 0))
        studio.photograph(name, folder, is_draft=is_draft)
        print('DONE', name, f'built in {built - began:.0f} s, photographed in {time.time() - built:.0f} s')
