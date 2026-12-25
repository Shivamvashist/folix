"""Models and photographs the avatars of the Cameo template.

blender -b -P tooling/avatars/avatars.py -- <folder> [--draft] [name ...]
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import studio  # noqa: E402
import founder  # noqa: E402, F401  (adds two portraits to PEOPLE)
from people import PEOPLE  # noqa: E402


if __name__ == '__main__':
    words = sys.argv[sys.argv.index('--') + 1 :]
    is_draft = '--draft' in words
    folder, *names = [word for word in words if not word.startswith('--')]
    os.makedirs(folder, exist_ok=True)
    for name in names or PEOPLE:
        scene = studio.clear()
        PEOPLE[name]()
        studio.set_up(scene, below=getattr(PEOPLE[name], 'below', 0))
        studio.photograph(name, folder, is_draft=is_draft)
        print('DONE', name)
