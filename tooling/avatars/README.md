# Avatars

The characters of the Cameo template, modelled in Python and rendered with Blender. Nothing here runs in the app: it only makes the pictures in `apps/web/public/avatars`.

| File         | What is in it                                            |
| ------------ | -------------------------------------------------------- |
| `clay.py`    | Shapes, materials and hair locks                         |
| `face.py`    | The head all characters share: eyes, nose, mouth, ears   |
| `people.py`  | Ten characters                                           |
| `founder.py` | Shades and Bucket hat, drawn after the founder           |
| `studio.py`  | Camera, lights and render settings                       |
| `avatars.py` | The list of characters, and the command                  |
| `pack.py`    | Turns renders into web pictures, writes `avatar-data.ts` |

## Make them again

Needs Blender 3.3 or later, and Python with Pillow.

```powershell
blender -b -P tooling/avatars/avatars.py -- <folder> --draft shades   # one quick draft
blender -b -P tooling/avatars/avatars.py -- <folder>                  # all, final quality
python tooling/avatars/pack.py <folder> apps/web/public/avatars packages/templates/src/cameo/avatar-data.ts
pnpm format
```

## Add one

1. Write it in `people.py` and add it to the list in `avatars.py`.
2. Add its id to `AVATAR_IDS` in `packages/schema/src/theme.ts` and its name to `packages/templates/src/cameo/avatars.ts`.
3. Render and pack. `pack.py` needs the renders of every character in the folder.
