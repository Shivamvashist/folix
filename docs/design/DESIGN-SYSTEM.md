# Folix design system

How the product looks and why. The values live in one file, [`apps/web/src/app/globals.css`](../../apps/web/src/app/globals.css). This document explains how to use them. Frontend rules: [../rules/03-frontend.md](../rules/03-frontend.md).

## 1. Direction

Folix is an editor, so the interface looks like a page that has been edited well: bone paper, ink text, a word struck out, another highlighted, a note in the margin. Those three marks (the strike, the highlighter and the handwriting) are the brand. Use them where they mean something, not as decoration.

- **Calm surface, strong type.** Hierarchy comes from size, weight and space before colour.
- **One brand colour.** Highlighter lime marks the single most important thing on a screen, the way a highlighter marks one line on a page. If everything is highlighted, nothing is.
- **The editing marks.** `.highlight` puts a highlighter stroke behind a word. A struck-out word shows what Folix replaces. `.note` is a handwritten margin note. One or two per screen at most.
- **Mono for labels.** Small uppercase mono text marks metadata: eyebrows, step numbers, counts. It gives the page a quiet technical voice that suits the developer audience.
- **Real content in illustrations.** Product visuals are built from markup with example content, labelled as an example.

## 2. Colour roles

Components use roles, never raw values. Each role has a light and a dark value, so a component written with roles works in both schemes.

| Role (Tailwind class stem)                         | Use for                                                               |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| `background` / `foreground`                        | The page and its main text                                            |
| `card` / `card-foreground`                         | Raised surfaces: cards, panels, the preview frame                     |
| `popover` / `popover-foreground`                   | Floating surfaces: menus, dialogs                                     |
| `muted` / `muted-foreground`                       | Quiet backgrounds, and secondary text                                 |
| `accent` / `accent-foreground`                     | Hover and selected backgrounds on neutral controls                    |
| `primary` / `primary-foreground`                   | The default solid button: ink in light, paper in dark                 |
| `secondary` / `secondary-foreground`               | Lower-emphasis solid controls                                         |
| `brand` / `brand-foreground`                       | The key action and key emphasis. Use sparingly.                       |
| `brand-soft`                                       | A quiet tint of the brand colour                                      |
| `brand-text`                                       | The brand colour as text: dark enough to read on paper                |
| `success`                                          | Confirmation                                                          |
| `chart`                                            | Data marks in charts (bars, lines). Never text                        |
| `destructive`                                      | Errors and destructive actions                                        |
| `border`, `input`, `ring`                          | Lines, field borders, focus rings                                     |
| `inverse` / `inverse-foreground` / `inverse-muted` | The dark band (principles, footer, login aside), dark in both schemes |
| `sidebar`                                          | The app's sidebar and tab bar: a shade under the page                 |
| `lamp`, `lamp-rim`, `lamp-through`                 | The light under a `LampGrid`. CSS variables only, no utility classes  |

Rules:

- No hex values, no arbitrary colour classes (`bg-[#...]`), no Tailwind palette colours (`bg-blue-600`). Lint blocks the first two.
- `brand` is a **background**, with `brand-foreground` (ink) text on it: the primary action, a highlight, a pill. Lime is too light to read as text on paper, so never use `text-brand` on a light surface. For brand-coloured text and handwriting use `text-brand-text`.
- Text on `background` or `card` is `foreground` or `muted-foreground`. Nothing lighter: it fails contrast.
- Adding a role: add the variable for both schemes, map it in `@theme inline`, check contrast (4.5:1 for text), and add a row here.

## 3. Type

| Family              | Token          | Use for                               |
| ------------------- | -------------- | ------------------------------------- |
| Bricolage Grotesque | `font-display` | Headings, the wordmark, large numbers |
| Geist               | `font-sans`    | Everything else                       |
| Geist Mono          | `font-mono`    | Labels, eyebrows, metadata, code      |
| Caveat              | `font-hand`    | Handwritten margin notes only         |

| Size token                                    | Use for                                  | Notes                                            |
| --------------------------------------------- | ---------------------------------------- | ------------------------------------------------ |
| `text-display`                                | The one hero heading on a marketing page | Fluid, tight leading and tracking                |
| `text-title`                                  | Section headings (`h2`)                  | Fluid                                            |
| `text-lead`                                   | The paragraph under a heading            | Fluid                                            |
| `text-4xl`, `text-3xl`, `text-2xl`, `text-xl` | Page and card headings in the app        | With `font-display font-semibold tracking-tight` |
| `text-base`                                   | Body                                     | `leading-relaxed` for paragraphs                 |
| `text-sm`                                     | Secondary text, controls                 |                                                  |
| `text-xs`                                     | Mono labels only                         | Never for body text                              |

- Headings are sentence case, `font-semibold`, and balanced (`text-wrap: balance` is global).
- The `.eyebrow` class is the standard label above a heading.
- Line length for reading text: 45 to 75 characters. Use `max-w-md` to `max-w-2xl`.
- Numbers that change or align use `tabular-nums`.

## 4. Space and layout

- **`Container`** sets the width of the public pages (`max-w-6xl`) and their gutters (`px-5`, `sm:px-8`). Every full-width section uses it.
- **The app is a different place** than the public pages: a sidebar, a slim top bar and pages up to 96rem wide (`app/app/(pages)/layout.tsx`). Flows with one thing to do (starting a portfolio) stay at `max-w-6xl` in the middle.
  - **From 1280px** the sidebar is 16rem wide. The button in the top bar folds it to its icons, and this browser remembers it.
  - **From 768px to 1280px, and in the editor,** it is always folded (4.5rem). The `rail:` variant in `globals.css` covers all three cases, so nothing is measured in code.
  - **Below 768px** the pages are in a tab bar at the bottom, and the theme is in the account menu. The tab bar leaves while a portfolio is being started.
  - `--bar` is the height of the top bar. Whatever sticks to the window adds it: `top-[calc(var(--bar)+0.75rem)]`.
  - A new page goes in `config/app-nav.ts`. The sidebar, the tab bar and the names in the top bar all read it.
- **The editor** uses the whole window (`app/app/(editor)/layout.tsx`) beside the folded sidebar and has a top bar only on phones, so the page being edited is close to its real width. It opens as visitors see the page, with `PanelCover` over the settings, and pressing that starts the editing. From `lg` up the settings panel is as tall as the window and scrolls by itself, with its status and tabs fixed on top and space at the end. Below `lg` it is a drawer over the bottom of the page (`EditorDock`), with its tabs always in reach. Every other app page sits in `app/app/(pages)`.
- **Section rhythm:** `py-20 sm:py-28` between marketing sections. App pages have their padding from the layout, and `mt-6` between the title and the content.
- **Scale:** use Tailwind's spacing steps. Common gaps: 4 (16px) between cards, 6 to 8 inside cards, 12 between a heading and its content.
- **Grid:** content sits on a 12-column feel without a literal grid class. Prefer two clear columns to many small ones.
- **Mobile first.** Everything stacks at 320px. Side-by-side layouts start at `md` or `lg`.
- **Radius:** `rounded-3xl` for cards and panels, `rounded-2xl` for inner blocks and icon tiles, `rounded-full` for buttons, pills and the header. All derive from `--radius`.
- **Headers:** the public pages and the tour have a floating pill. The app has no such header, so people notice that they are inside.
- **Elevation:** borders first. `shadow-soft` on hover or for a raised button, `shadow-lift` for the one floating object on a screen. Never stack shadows.

## 5. Components

Every building block is shown live, in both themes, at `/styleguide` (`apps/web/src/app/styleguide/page.tsx`). Build new screens from these blocks. When you create a new block, add it there and to this table. Small interactive pieces are collected at `/lab` (development only).

| Component                                        | Where                                          | Use for                                                                                                               |
| ------------------------------------------------ | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `Button`                                         | `components/ui/button.tsx`                     | Actions: submit, toggle, open                                                                                         |
| `LinkButton`                                     | `components/shared/link-button.tsx`            | Navigation that looks like a button                                                                                   |
| `Input`, `Label`                                 | `components/ui/`                               | Form fields. Always paired.                                                                                           |
| `Badge`                                          | `components/ui/`                               | Status pills                                                                                                          |
| `Container`                                      | `components/layout/container.tsx`              | Page width and gutters                                                                                                |
| `SectionHeading`                                 | `components/layout/section-heading.tsx`        | Eyebrow, title and lead that open a marketing section                                                                 |
| `Logo`, `LogoMark`                               | `components/brand/logo.tsx`                    | The mark and wordmark                                                                                                 |
| `Panel`                                          | `components/shared/panel.tsx`                  | The one container shape: card, muted, brand, inverse, dashed                                                          |
| `PageHeader`, `SectionHeader`                    | `components/shared/page-header.tsx`            | The top of every app screen (`text-3xl` to `text-4xl`), and of each section in it                                     |
| `Highlight`, `Struck`, `Note`                    | `components/shared/marks.tsx`                  | The three editing marks                                                                                               |
| `IconTile`                                       | `components/shared/icon-tile.tsx`              | An icon in a rounded square, at the top of a panel                                                                    |
| `ThemeToggle`                                    | `components/shared/theme-toggle.tsx`           | Light and dark as one icon. In the public header.                                                                     |
| `Reveal`                                         | `components/shared/reveal.tsx`                 | Fades and lifts content in when it scrolls into view                                                                  |
| `DraggableFloat`                                 | `components/shared/draggable-float.tsx`        | A decorative card that bobs, drags and springs back                                                                   |
| `PublishButton`                                  | `components/editor/publish-button.tsx`         | The publish key, driven by a stage and an up-to-date flag                                                             |
| `AddressField`, `AddressMessage`, `AddressIdeas` | `components/editor/address-field.tsx`          | Where an address is typed. Its border and ring go around all of it. With `useAddress`                                 |
| `EditorDock`                                     | `components/editor/editor-dock.tsx`            | The settings beside the page, or a drawer on narrow screens                                                           |
| `PanelCover`, `ViewBar`                          | `components/editor/`                           | The way from looking at a page to editing it, wide and narrow                                                         |
| `LaunchKey`, `LaunchShow`                        | `components/launch/`                           | The first publish of a page. Once per portfolio, nowhere else. In `/lab`                                              |
| `ScrollRow`                                      | `components/shared/scroll-row.tsx`             | A row longer than its box: it fades where there is more, and has a button there                                       |
| `ScaledPreview`                                  | `components/templates/scaled-preview.tsx`      | A real page, small. It takes its turn, and is only there near the screen                                              |
| `TemplatePoster`                                 | `components/templates/template-poster.tsx`     | A template as a picture: at rest in the gallery, or blurred while a page is on its way                                |
| `PreviewLoading`, `PreviewSheen`                 | `components/templates/preview-loading.tsx`     | Where a page is about to be                                                                                           |
| `LiveNote`, `LiveUpdateButton`                   | `components/editor/live-note.tsx`              | Whether visitors see the latest, and the key to put it right. Same height in every state but failure                  |
| `UnpublishedDot`                                 | `components/shared/unpublished-dot.tsx`        | Marks edits that are not live yet. Always with words                                                                  |
| `SettingSwitch`                                  | `components/editor/setting-switch.tsx`         | A page setting that saves itself: label, switch, what it means now                                                    |
| `SwitchTemplateButton`                           | `components/editor/switch-template-button.tsx` | A hand of cards that opens the template list                                                                          |
| `Checkbox`, `Switch`, `Textarea`                 | `components/ui/`                               | A pen-drawn tick for a choice in a form, a switch for what takes effect at once, and longer text. Always with a label |
| `ReviewGroup`                                    | `components/intake/review-group.tsx`           | A titled block on a screen where details are checked                                                                  |
| `FloatingActionBar`                              | `components/intake/floating-action-bar.tsx`    | Back and forward on a long screen. Settles at the end                                                                 |
| `JsonLd`                                         | `components/shared/json-ld.tsx`                | Structured data for search engines                                                                                    |
| `Sidebar`, `TabBar`, `TopBar`                    | `components/app/`                              | The frame of the app. See section 4                                                                                   |
| `AccountMenu`                                    | `components/app/account-menu.tsx`              | Who is signed in: settings, moderation, sign out. In the sidebar and the top bar                                      |
| `Select`                                         | `components/ui/select.tsx`                     | One of a list, opened on a press: which page, which order. For a few short choices use `ChoicePills`                  |
| `ThemeSwitch`                                    | `components/app/theme-switch.tsx`              | Light and dark with both names, where there is room                                                                   |
| `ChoicePills`                                    | `components/shared/choice-pills.tsx`           | One of a few, all in view: a filter, a range                                                                          |
| `StatTile`                                       | `components/dashboard/stat-tile.tsx`           | One figure, with what to compare it to                                                                                |
| `StatusPill`                                     | `components/shared/status-pill.tsx`            | Live, Draft or Taken down                                                                                             |
| `CopyButton`                                     | `components/shared/copy-button.tsx`            | Copies a text and says so                                                                                             |
| `PagePeek`                                       | `components/portfolios/page-peek.tsx`          | The top of a portfolio's draft, small: the real page in a frame                                                       |
| `SettingsRow`                                    | `components/settings/settings-row.tsx`         | One subject on the settings page                                                                                      |
| `StepScreen`, `StepTitle`                        | `components/intake/step-screen.tsx`            | One step of a flow. Moves focus to its title                                                                          |
| `OffTemplateNotice`                              | `components/editor/off-template-notice.tsx`    | Above the page while its template is switched off: what happened, keep Ink or pick another                            |
| `BannedNotice`                                   | `components/auth/banned-notice.tsx`            | On the sign-in page: the account is banned, why, and where to write                                                   |
| `EditorNotice`                                   | `components/editor/editor-notice.tsx`          | What went wrong while saving, and what to do                                                                          |
| `MessageBox`                                     | `packages/templates/src/message/`              | The form in a template's Contact section, with four send buttons                                                      |
| `LampGrid`, `LampSheet`                          | `components/shared/lamp-grid.tsx`              | Cards with one light under them that follows the pointer                                                              |
| `FoundChip`                                      | `components/intake/cv/found-chip.tsx`          | One detail read from a CV                                                                                             |
| `TasteTile`                                      | `components/tastes/taste-tile.tsx`             | A template as one small picture that answers when picked                                                              |
| `MachineScene`, `Claw`, `Gear`, `BuildSheet`     | `components/machine/`                          | The Folix machine, on the tour and in every way to start a portfolio. See [MOTION-LIBRARY.md](MOTION-LIBRARY.md)      |
| `KeyButton`                                      | `components/shared/key-button.tsx`             | The one press that moves a flow on. It has an edge and goes down                                                      |
| `IntakeProgress`                                 | `components/intake/intake-progress.tsx`        | The named parts of a flow, and where it is                                                                            |
| `HeroMachine`                                    | `components/marketing/hero-machine.tsx`        | The machine in the hero. Dropping the CV opens the tour at the reading                                                |
| `CvMachine`                                      | `components/intake/cv/cv-machine.tsx`          | A real CV, dropped anywhere on the page or picked with the key                                                        |

- Buttons are pills. `brand` is the one key action on a screen, `default` (ink) is every other solid action. The default size is already 44px tall: do not pass height classes.
- Do not hand-write a card: use `Panel`. Do not hand-write a page title: use `PageHeader`.
- Focus is always visible: `focus-visible:ring-3 focus-visible:ring-ring/50`.
- Icons come from `lucide-react`, 16 to 24px, stroke width 1.75 to 2. Decorative icons carry `aria-hidden`.
- Add a shadcn primitive with `pnpm dlx shadcn@latest add <name>` from `apps/web`, then restyle with tokens if needed.

## 6. Motion

- **Use what is there.** The pieces of the onboarding and the tour are described, with their timing, in [MOTION-LIBRARY.md](MOTION-LIBRARY.md).
- **Two tools.** CSS for entrances and loops (`animate-rise`, `animate-bob`, `animate-marquee`, `animate-sweep`). The `motion` library for what CSS cannot do: drag with spring-back, scroll-linked transforms, in-view reveals.
- **Entrance:** `animate-rise` on the hero, staggered by 80ms with `[animation-delay:...]`. Below the fold, wrap content in `Reveal`.
- **Springs, not easings,** for anything the user moves or that follows the scroll. They feel physical.
- **Scroll-driven sections** (the process stack) pin, animate from scroll position, and always have a plain version for reduced motion and the same content as text for screen readers.
- **Dragging** is for mouse and trackpad only. On touch screens it would hijack scrolling.
- **Interaction:** 200ms colour and shadow transitions. Buttons move 1px down on press.
- Animate `transform` and `opacity` only.
- `prefers-reduced-motion` switches CSS motion off globally, and every `motion` component checks `useReducedMotion()`. Where the answer decides what is rendered, use `useMediaQuery(REDUCED_MOTION)`: it agrees with the server. Nothing important may depend on an animation finishing to become visible or usable.

## 7. Light and dark themes

The theme is the `data-theme` attribute on `<html>`. A small inline script in the root layout sets it before the page paints, from the visitor's saved choice or, without one, the system setting, so there is no flash. `ThemeToggle` switches it and remembers the choice (`src/lib/theme.ts`).

Components written with roles need no `dark:` classes. Use `dark:` only for a real difference in treatment. Check both themes for every new screen. The `inverse` roles are dark in both themes.

## 8. Voice

Plain words, short sentences, sentence case. Buttons say what happens. No exclamation marks, no jargon, no em-dashes. Marketing copy claims only what the product does.

## 9. Portfolio templates

Templates have their own visual identity and do **not** use the app's brand colours. They take a `theme` (an accent and a font pair chosen from fixed sets) and apply it as CSS variables on their root element. The rules for templates are in [../rules/03-frontend.md](../rules/03-frontend.md), section 10. Each template keeps its tokens in its own `style.ts`, in oklch, never the app's roles.

| Template | Character                                                                                                                                                  | Type                                   | Motion                                                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Folio    | Editorial and light, a magazine feature                                                                                                                    | Sans display, serif accents            | Little: hover only                                                                                                                                                          |
| Console  | Dark and technical, one terminal window that behaves like one                                                                                              | Mono                                   | Window lamps that answer, a status line, light along card edges, a tool marked everywhere it was used, a prompt that takes real commands                                    |
| Canvas   | A design file: paper frames on a dark dotted board, labels above frames, sticky notes for skills                                                           | Sans, mono labels, hand-drawn headings | Spring camera (drag with fling, zoom to the pointer, fly to a frame), a drifting owner cursor                                                                               |
| Index    | A typographic catalogue: a numbered list on the left, one open entry on the right, hairlines and lots of paper                                             | Instrument Serif display, mono labels  | Shared-layout marker, blur-in panels, title scramble, a rolling position counter                                                                                            |
| Reel     | A film edit at night: graphite panels, a viewfinder, a timeline with story, work, roles and skills tracks                                                  | Archivo expanded display, mono labels  | Playhead scrub and glide, wipe cuts between clips, clip progress bar, rolling timecode                                                                                      |
| Deck     | Paper cards on a felt table tinted by the accent, corner marks like playing cards, a rubber stamp                                                          | Young Serif titles, mono labels        | Throw with spring return, cards shuffle up, pointer tilt with a sheen, cards dealt out                                                                                      |
| Ink      | One short page of warm paper, a narrow column, roman numeral section marks, a doodle pad near the end                                                      | Newsreader (italic name), small caps   | Ink cursor that names actions, signature stroke, drawn hairlines, rows that open, skills ribbon                                                                             |
| Nova     | One night under a long exposure: every role and project is a star trail as long as it lasted, around one still star, until dawn                            | Jost titles                            | The sky draws itself, turns with a hand or the year dial, and lights the trail that is being read                                                                           |
| Alcove   | A chalk wall in daylight: things are carved into it or set on it, and one movable sun lights them all. Pip, a pebble, lives there                          | Gabarito titles                        | Shadows turn with the sun, paper layers slide, niches open and make room, keys and steps press in                                                                           |
| Pond     | Pale water that deepens down the page: koi and their shadows below, lily pads, stepping stones, a fishing float                                            | Hedvig Letters Serif titles            | Swimming koi, rings, letters that bob, pads that flower, words that drift apart                                                                                             |
| Loupe    | A precise, printed page on cool paper. The name stands under a real lens, and what looks like a grey rule is the whole career in letters too small to read | Atkinson Hyperlegible Next throughout  | The lens drifts, follows a hand and magnifies whatever print it lies on; projects come into focus as they reach the middle                                                  |
| Weft     | A weaving mill's sample book: the name woven into cloth in the accent, a cloth for every project, tape measure, shade card, labels                         | Special Gothic Expanded One titles     | Cloth weaves itself in and gives under a hand, stripes light up per tool, a needle sews down the margin                                                                     |
| Cameo    | A 3D character says hello from behind the owner's name; warm paper, one loud typeface, hand-drawn doodles                                                  | Anybody titles                         | The head follows the pointer, letters widen under it, sections slide over one another, cards pile up, doodles answer a press                                                |
| Unfold   | A pop-up book on a table, in card of five colours. Every project is a paper scene of its own; the words stand beside it                                    | Bagel Fat One titles                   | The scroll turns the pages and the scenes stand up and fold flat; paper wobbles when tapped, a drag looks around, a pulled cord turns the lamp off and the windows light up |
| Chord    | A concert poster flooded with the accent, near-black type from edge to edge, and a string for every tool behind it                                         | Big Shoulders, black, in capitals      | Strings ring when a hand crosses them and letters jump with them; projects play as chords, one button plays the career. Silent until asked                                  |
| Kiln     | A potter's studio on pale plaster, in five real glazes. One pot goes through the page: wheel, glaze, kiln, shelf. Every project is a pot                   | Gloock titles                          | Clay gives under a hand and keeps its shape, glaze runs as the scroll dips the pot, rings turn gold, the kiln flares when stoked, a sent note falls into the pot            |
| Mantle   | A castle hall at night in one deep colour, iron and gilt. A masked figure on one side, the words on the other                                              | Grenze Gotisch titles, light           | The mask closes and watches the pointer, the camera travels between sections, armour locks on role by role, rays and rings light up with the text, titles catch torchlight  |

The **Type** column is the default. Owners can replace the heading font and the text font from fixed lists (decision 133): write `font-<template>` or `font-title` for headings and `font-sans` for running text, and the choice applies by itself. Mono labels stay mono.

Rules the interactive templates (Canvas, Index, Reel, Deck, Ink, Nova, Alcove, Pond, Loupe, Weft, Cameo, Unfold, Chord, Kiln, Mantle) follow:

- **Every word is in the server HTML.** Canvas is a stack of frames and Reel a list of clips on narrow screens; Index and Deck show one item at a time but render all of them.
- **Keyboard first.** Canvas: arrows pan, plus and minus zoom, 0 fits everything, 1 returns to 100%, and tabbing to a frame off screen flies to it. Index: arrows, Home and End move through entries. Reel: Space or K plays, arrows or J and L step between clips, Home rewinds. Deck: the arrows throw and bring back cards, Escape closes the spread. Every item has its own link (`#work-<id>`) in all four.
- **Alcove and Pond:** the sun is a native slider, pads are tabs (arrows, Home, End), niches are buttons, and "Feed the fish" does what tapping the water does. Decorative pieces are hidden from screen readers. With reduced motion the koi are one still picture and Pip only sits.
- **Loupe and Weft:** the lens is only for eyes: everything under it is on the page as text, and it is hidden from screen readers. Swatches are tabs (arrows, Home, End). The grid of tools against work is a real table. How they move and why: [MICRO-INTERACTIONS.md](MICRO-INTERACTIONS.md).
- **Console:** the prompt is a real text field and every command does what a link on the page does too. The window's red lamp refuses politely, yellow folds the page and green makes it wide.
- **Nova and Cameo:** the sky turns by drag, by scroll or with the year dial, a native slider. Characters and trails repeat what the text says and are hidden from screen readers. Paper that slides over a section never keeps a focused control covered (`cameo/uncover.ts`). With reduced motion the sky is one still picture and the character a plain image.
- **Unfold:** the book repeats the text and is hidden from screen readers; ribbons are plain links to the sections. Its colours are plain hex (`unfold/palette.ts`), as in Kiln (`glazes.ts`) and Mantle (`palette.ts`), because they are drawn on a canvas and lit in 3D. A new scene is a function in `unfold/scenes.ts` made of cards that cut, print and shine. With reduced motion pages change without turning.
- **Chord:** the strings stand behind everything that is read, never over it. Whatever a hand can do on the strings, a button does too. Sound starts only with a press, and the switch for it stays in reach. With reduced motion the strings stay still and light up instead.
- **Kiln and Mantle:** the scenes repeat the text and are hidden from screen readers. Pointing at a result lights its ring or its ray, and the other way round. Without WebGL a flat drawing takes the place of the scene. With reduced motion, and in the editor, everything is shown finished and only a hand moves it.
- **Mantle:** a part of the page says where in the hall it takes place with `data-place` and `data-side`, and the camera goes there. Leave at least 40% of a window free above and below when the words change sides, or they cross the figure. Words never stand on the bare scene: the stage darkens their side, and on a phone they bring their own night (`WORDS`).
- **Stick below the app's bars.** Whoever shows the template sets `--page-top`: write `var(--page-top,0px)` in the `top` of sticky parts and in scroll margins.
- **Contact holds a `MessageBox`** when `ui.messages` is set. Pass it a look made from the template's own tokens and one of the four send buttons. While a person writes, the template keeps still: no keys, no panning, no tilting, no advancing.
- **Do not export class strings from a `'use client'` file** for a server component to use: there they arrive as references, not text. Put them in `style.ts`.
- **Reduced motion** turns camera flights, playhead glides and card throws into jumps, removes the drifting cursor and the tilt, and skips the scramble, blur and wipe. If it changes what is drawn first, do it in CSS (`motion-safe:`, `motion-reduce:`): the server cannot know the setting (decision 163).

## Premium

- **Foil** (`.foil`, tokens `--foil-1` to `--foil-4`) is on premium things and on nothing else, so it always means the same. `.foil-light` lets it drift, and `FOIL_HANDLERS` (`lib/foil-light.ts`) lets it follow the pointer.
- **Dark paper** (`bg-pass`, `bg-pass-raised`, `text-pass-foreground`, `text-pass-muted`) is the same in both themes.
- **`PassTicket`** is the pass itself, measured from its own width. **`PremiumTag`** stands beside a premium thing, **`PremiumMark`** where there is no room for a word. Neither is ever on somebody's page.
- **The window** opens only because somebody pressed something: `usePremium().ask({ feature, place })`. It shows the feature moving, says one line, and "Not now" is as easy to find as the way on. No countdowns, no crossed out prices.
