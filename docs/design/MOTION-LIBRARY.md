# Motion library

The moving pieces of the Folix app, what each one is for, and how to use it in a new screen. The rules behind them are in [MICRO-INTERACTIONS.md](MICRO-INTERACTIONS.md). Try all of them at `/lab` (development only), under "The machine" and "Tastes". Paths are from `apps/web/src`.

## One story

A CV goes into a machine, is read inside it, and comes out as a website. The public tour (`/how-it-works`) plays that story with an example. Making a real portfolio (`/app/new`) is the same story with the person's own details, built from the same pieces. So a new step should answer one question first: **where in the story is this?**

| Place          | What it looks like                            | Where it is used                                |
| -------------- | --------------------------------------------- | ----------------------------------------------- |
| Outside        | The machine, a claw, a sheet of paper         | Tour step 1, the start page, CV upload          |
| Inside         | Dark in both themes, gears turning far behind | Reading a CV, picking a taste (tour), the build |
| On the way out | A light page, the sheet hanging in the claw   | Questions, checking details, picking the look   |
| Out            | The website itself                            | The example page, the editor                    |

## The pieces

| Piece            | File                                | Use it for                                                                        | Do not use it for                         |
| ---------------- | ----------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------- |
| `MachineScene`   | `components/machine/machine-scene`  | Taking in something: a sheet falls into the slot and the camera follows it inside | A second time in one flow                 |
| `CvMachine`      | `components/intake/cv/cv-machine`   | A real file: picked with the key, or dropped anywhere on the page                 | Files that are not a CV                   |
| `MachineInside`  | `components/machine/machine-inside` | The dark background of anything that happens inside                               | Screens with a lot to read or fill in     |
| `ScanBay`        | `components/machine/scan-bay`       | The place where a sheet lands, with a `CvScanner` in it                           |                                           |
| `BuildSheet`     | `components/machine/build-sheet`    | The wait while a page is made. It ends looking like the template that was picked  | Waits of unknown length                   |
| `Claw`           | `components/machine/claw`           | Holding a sheet that is not finished yet                                          | Decoration on its own                     |
| `Gear`           | `components/machine/gear`           | Showing that something is working                                                 | Icons                                     |
| `KeyButton`      | `components/shared/key-button`      | The one press that moves a flow on: Continue, Looks right, Build                  | Back, Skip, links, more than one a screen |
| `TasteTile`      | `components/tastes/taste-tile`      | A template in one word. `isChoice` where the pick can be changed                  | Listing every template                    |
| `FittingRoom`    | `components/intake/fitting-room`    | The person's own page, large, in the look they picked                             | Example content                           |
| `IntakeProgress` | `components/intake/intake-progress` | Where a flow is: named parts, not a number of steps                               | Flows of one or two screens without parts |
| `ProfileCard`    | `components/intake/profile-card`    | The answers landing on the page as they are given. It swings when `swing` changes | Phones: it is hidden there                |
| `FoundChip`      | `components/intake/cv/found-chip`   | One detail that came off a page                                                   | Things the person typed                   |

Helpers: `useFileDrop` (a file held over or dropped on the page), `usePull` (pulling the sheet by hand), `getBuildLook` (what the build ends as, for any template), `handOverCv` and `takeCv` (a file that is picked on one page and read on the next, in memory only).

## Using the machine

```tsx
const scene = useRef<MachineSceneHandle>(null);

<MachineScene
  ref={scene}
  words={MACHINE_WORDS} // what the front and the lamp say: content/machine.ts
  keyLabel="Drop the CV"
  isPullable // can also be pulled down by hand
  isStill={isStill} // from useMediaQuery(REDUCED_MOTION)
  onPress={() => scene.current?.feed()}
  onEntered={() => setStage('read')} // the screen is dark now
  className="text-[length:clamp(10px,...,17px)]" // one em is one part of the scene
>
  {/* what is on the sheet */}
</MachineScene>;
```

- The scene is 24em wide and 34.5em high. Set its size only through the font size, and never below 9.5px: the key has to stay at least 44px high.
- What comes next must start on `MachineInside`, or the screen flashes. If it is another page, its loading state has to be dark too (`CvLoading`).
- Whatever holds the scene must not be animated with a transform while it plays: the dark cover is fixed to the window. Clip sideways overflow on the page around it (`overflow-x-clip`), not on the card.
- The machine also stands in the hero of the landing page (`HeroMachine`). It calls `enterTourWithCv()` and opens the tour, which then starts at the reading (`lib/tour-entry.ts`). The header leaves with the camera: both screens are only `MachineInside` when they change places.
- On a page that scrolls, set `isPullable` for a mouse only. Under a finger the sheet would stop the scrolling, and the key does the same.
- Next keeps a page alive after leaving it. Give the scene a new `key` when the page is left, or it is still fed on the way back.

## Timing

| Moment                  | Length         | Why                                                                        |
| ----------------------- | -------------- | -------------------------------------------------------------------------- |
| A key going down        | 150 ms         | It answers the finger                                                      |
| The next question       | 120 ms out     | Someone who types can go on typing                                         |
| The fall and the camera | 1.8 s          | Once per flow. It covers the start of the upload                           |
| Reading a CV            | at least 2.4 s | Reading it takes well under a second, but then nobody sees what was found  |
| A taste answering       | 0.9 s          | The page it stands for comes into view while it ends                       |
| The build               | 2.1 s          | Creating the portfolio happens behind it. What goes wrong is shown at once |

## Rules

1. **Movement never holds up the person.** Whatever has to be sent is sent while something moves, not after.
2. **An error ends the show.** The scene goes away and the reason stands where the action was. The lamp says "not this" to a wrong file.
3. **Every extra has a plain way beside it.** Pulling the sheet has a key, dropping a file has a file picker, tastes have the full list of templates.
4. **Reduced motion skips it.** No fall, no camera, no build: the same steps, one after the other. Ask with `useMediaQuery(REDUCED_MOTION)`.
5. **Screen readers get one sentence** for each scene (`role="status"`), and the drawing is hidden from them.
6. **What is in a CV is never shown while it is read.** The sheet has the file's name and grey lines.
