# Avatars

The characters of the Cameo template, modelled in Python and rendered with Blender. Nothing here runs in the app: it only makes the pictures in `apps/web/public/avatars`.

| File         | What is in it                                                                    |
| ------------ | -------------------------------------------------------------------------------- |
| `sculpt.py`  | Clay as signed distances: shapes that melt together, and the surface around them |
| `face.py`    | The head all characters share: skull, lids, nose, lips or grin, ears, paint      |
| `groom.py`   | Hair, strand by strand: roots, combing, clumps and locks                         |
| `looks.py`   | Materials, small round things, wires and hoops                                   |
| `jewels.py`  | Glasses, silver, things that lie on the skin                                     |
| `teeth.py`   | Rows of teeth, gums and set stones                                               |
| `cast_*.py`  | Seven of the nine characters                                                     |
| `roster.py`  | The list every `@avatar` puts itself on                                          |
| `studio.py`  | Camera, lights and render settings                                               |
| `avatars.py` | The command                                                                      |
| `pack.py`    | Turns renders into web pictures, writes `avatar-data.ts`                         |
| `hand.py`    | The potter's hand of the Kiln template, from open to fist, with its own `pack`   |

## Make them again

Needs Blender 3.3 or later, and Python with Pillow.

```powershell
blender -b -P tooling/avatars/avatars.py -- <folder> --draft turban   # one quick draft
blender -b -P tooling/avatars/avatars.py -- <folder>                  # all, final quality
python tooling/avatars/pack.py <folder> apps/web/public/avatars packages/templates/src/cameo/avatar-data.ts
pnpm format
```

A draft takes about a minute for one character, the final picture two to three.

## Shades and Bucket hat

These two are drawn after the founder, who prefers how they first looked. Their pictures come from the first version of these tools (commit `e02e322`) and are not made again. `pack.py` leaves the pictures alone and only copies their numbers.

## Add one

1. Write it in a `cast_*.py` with `@avatar` above it. A new file is imported in `avatars.py`. Give the face an opinion: a raised brow, one lazy lid, a crooked smile. A neutral face looks like nobody.
2. Add its id to `AVATAR_IDS` in `packages/schema/src/theme-options.ts`, its name to `packages/templates/src/cameo/avatars.ts`, and the colour of its eyes to `IRIS` in `pack.py`.
3. Render and pack. `pack.py` needs the renders of every character in the folder.

## Change or take one out

When a picture changes under its old name, raise `VERSION` in `cameo/avatars.ts`, so nobody sees an old picture with new eyes.

To take one out, remove it from those lists, delete its pictures, and add its id to `RETIRED_AVATARS` with the character that takes its place. Portfolios that were saved with it keep working.
