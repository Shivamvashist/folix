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

- **`Container`** sets the page width (`max-w-6xl`) and gutters (`px-5`, `sm:px-8`). Every full-width section uses it.
- **The editor is the one exception:** it uses the whole window (`app/app/(editor)/layout.tsx`), so the page being edited is close to its real width. From `lg` up the settings panel is as tall as the window and scrolls by itself, with its status and tabs fixed on top and space at the end. Every other app page sits in `app/app/(pages)`.
- **Section rhythm:** `py-20 sm:py-28` between marketing sections. App pages use `py-10 sm:py-14`.
- **Scale:** use Tailwind's spacing steps. Common gaps: 4 (16px) between cards, 6 to 8 inside cards, 12 between a heading and its content.
- **Grid:** content sits on a 12-column feel without a literal grid class. Prefer two clear columns to many small ones.
- **Mobile first.** Everything stacks at 320px. Side-by-side layouts start at `md` or `lg`.
- **Radius:** `rounded-3xl` for cards and panels, `rounded-2xl` for inner blocks and icon tiles, `rounded-full` for buttons, pills and the header. All derive from `--radius`.
- **Headers:** the marketing header and the app header are the same floating pill, so the product feels like one place.
- **Elevation:** borders first. `shadow-soft` on hover or for a raised button, `shadow-lift` for the one floating object on a screen. Never stack shadows.

## 5. Components

Every building block is shown live, in both themes, at `/styleguide` (`apps/web/src/app/styleguide/page.tsx`). Build new screens from these blocks. When you create a new block, add it there and to this table. Small interactive pieces are collected at `/lab` (development only).

| Component                     | Where                                          | Use for                                                               |
| ----------------------------- | ---------------------------------------------- | --------------------------------------------------------------------- |
| `Button`                      | `components/ui/button.tsx`                     | Actions: submit, toggle, open                                         |
| `LinkButton`                  | `components/shared/link-button.tsx`            | Navigation that looks like a button                                   |
| `Input`, `Label`              | `components/ui/`                               | Form fields. Always paired.                                           |
| `Badge`                       | `components/ui/`                               | Status pills                                                          |
| `Container`                   | `components/layout/container.tsx`              | Page width and gutters                                                |
| `SectionHeading`              | `components/layout/section-heading.tsx`        | Eyebrow, title and lead that open a marketing section                 |
| `Logo`, `LogoMark`            | `components/brand/logo.tsx`                    | The mark and wordmark                                                 |
| `Panel`                       | `components/shared/panel.tsx`                  | The one container shape: card, muted, brand, inverse, dashed          |
| `PageHeader`, `SectionHeader` | `components/shared/page-header.tsx`            | The top of every app screen, and of each section in it                |
| `Highlight`, `Struck`, `Note` | `components/shared/marks.tsx`                  | The three editing marks                                               |
| `IconTile`                    | `components/shared/icon-tile.tsx`              | An icon in a rounded square, at the top of a panel                    |
| `ThemeToggle`                 | `components/shared/theme-toggle.tsx`           | Light and dark switch. One in every header.                           |
| `Reveal`                      | `components/shared/reveal.tsx`                 | Fades and lifts content in when it scrolls into view                  |
| `DraggableFloat`              | `components/shared/draggable-float.tsx`        | A decorative card that bobs, drags and springs back                   |
| `PublishButton`               | `components/editor/publish-button.tsx`         | The publish key, driven by a stage and an up-to-date flag             |
| `SwitchTemplateButton`        | `components/editor/switch-template-button.tsx` | A hand of cards that opens the template list                          |
| `Checkbox`, `Textarea`        | `components/ui/`                               | A pen-drawn tick, and longer text. Always with a label                |
| `ReviewGroup`                 | `components/intake/review-group.tsx`           | A titled block on a screen where details are checked                  |
| `FloatingActionBar`           | `components/intake/floating-action-bar.tsx`    | Back and forward on a long screen. Settles at the end                 |
| `JsonLd`                      | `components/shared/json-ld.tsx`                | Structured data for search engines                                    |
| `AppMenu`                     | `components/app/app-menu.tsx`                  | The app's pages on a phone                                            |
| `StepScreen`, `StepTitle`     | `components/intake/step-screen.tsx`            | One step of a flow. Moves focus to its title                          |
| `EditorNotice`                | `components/editor/editor-notice.tsx`          | What went wrong while saving, and what to do                          |
| `MessageBox`                  | `packages/templates/src/message/`              | The form in a template's Contact section, with four send buttons      |
| `LampGrid`, `LampSheet`       | `components/shared/lamp-grid.tsx`              | Cards with one light under them that follows the pointer              |
| `FoundChip`                   | `components/intake/cv/found-chip.tsx`          | One detail read from a CV                                             |
| `TasteTile`                   | `components/tour/taste-tile.tsx`               | A template as one small picture that answers when picked              |
| `Machine`, `Claw`, `Gear`     | `components/tour/`                             | The Folix machine of the tour. Sized in em, so it scales as one piece |

- Buttons are pills. `brand` is the one key action on a screen, `default` (ink) is every other solid action. The default size is already 44px tall: do not pass height classes.
- Do not hand-write a card: use `Panel`. Do not hand-write a page title: use `PageHeader`.
- Focus is always visible: `focus-visible:ring-3 focus-visible:ring-ring/50`.
- Icons come from `lucide-react`, 16 to 24px, stroke width 1.75 to 2. Decorative icons carry `aria-hidden`.
- Add a shadcn primitive with `pnpm dlx shadcn@latest add <name>` from `apps/web`, then restyle with tokens if needed.

## 6. Motion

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

| Template | Character                                                                                                                          | Type                                   | Motion                                                                                                                       |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Folio    | Editorial and light, a magazine feature                                                                                            | Sans display, serif accents            | Little: hover only                                                                                                           |
| Console  | Dark and technical, a terminal session                                                                                             | Mono                                   | Little: a blinking caret                                                                                                     |
| Canvas   | A design file: paper frames on a dark dotted board, labels above frames, sticky notes for skills                                   | Sans, mono labels, hand-drawn headings | Spring camera (drag with fling, zoom to the pointer, fly to a frame), a drifting owner cursor                                |
| Index    | A typographic catalogue: a numbered list on the left, one open entry on the right, hairlines and lots of paper                     | Instrument Serif display, mono labels  | Shared-layout marker, blur-in panels, title scramble, a rolling position counter                                             |
| Reel     | A film edit at night: graphite panels, a viewfinder, a timeline with story, work, roles and skills tracks                          | Archivo expanded display, mono labels  | Playhead scrub and glide, wipe cuts between clips, clip progress bar, rolling timecode                                       |
| Deck     | Paper cards on a felt table tinted by the accent, corner marks like playing cards, a rubber stamp                                  | Young Serif titles, mono labels        | Throw with spring return, cards shuffle up, pointer tilt with a sheen, cards dealt out                                       |
| Ink      | One short page of warm paper, a narrow column, roman numeral section marks, a doodle pad near the end                              | Newsreader (italic name), small caps   | Ink cursor that names actions, signature stroke, drawn hairlines, rows that open, skills ribbon                              |
| Nova     | One night under a long exposure: every role and project is a star trail as long as it lasted, around one still star, until dawn    | Jost titles                            | The sky draws itself, turns with a hand or the year dial, and lights the trail that is being read                            |
| Alcove   | A chalk wall in daylight: things are carved into it or set on it, and one movable sun lights them all. Pip, a pebble, lives there  | Gabarito titles                        | Shadows turn with the sun, paper layers slide, niches open and make room, keys and steps press in                            |
| Pond     | Pale water that deepens down the page: koi and their shadows below, lily pads, stepping stones, a fishing float                    | Hedvig Letters Serif titles            | Swimming koi, rings, letters that bob, pads that flower, words that drift apart                                              |
| Loupe    | A whole career on one sheet of microfilm lying on a light table, with a glass to read it by and the full text alongside            | Atkinson Hyperlegible Next throughout  | The glass follows a hand or rests on what is being read, frames light up for a skill, a lamp switch darkens the page         |
| Weft     | A weaving mill's sample book: the name woven into cloth in the accent, a cloth for every project, tape measure, shade card, labels | Special Gothic Expanded One titles     | Cloth weaves itself in and gives under a hand, stripes light up per tool, a needle sews down the margin                      |
| Cameo    | A 3D character says hello from behind the owner's name; warm paper, one loud typeface, hand-drawn doodles                          | Anybody titles                         | The head follows the pointer, letters widen under it, sections slide over one another, cards pile up, doodles answer a press |

The **Type** column is the default. Owners can replace the heading font and the text font from fixed lists (decision 133): write `font-<template>` or `font-title` for headings and `font-sans` for running text, and the choice applies by itself. Mono labels stay mono.

Rules the interactive templates (Canvas, Index, Reel, Deck, Ink, Nova, Alcove, Pond, Loupe, Weft, Cameo) follow:

- **Every word is in the server HTML.** Canvas is a stack of frames and Reel a list of clips on narrow screens; Index and Deck show one item at a time but render all of them.
- **Keyboard first.** Canvas: arrows pan, plus and minus zoom, 0 fits everything, 1 returns to 100%, and tabbing to a frame off screen flies to it. Index: arrows, Home and End move through entries. Reel: Space or K plays, arrows or J and L step between clips, Home rewinds. Deck: the arrows throw and bring back cards, Escape closes the spread. Every item has its own link (`#work-<id>`) in all four.
- **Alcove and Pond:** the sun is a native slider, pads are tabs (arrows, Home, End), niches are buttons, and "Feed the fish" does what tapping the water does. Decorative pieces are hidden from screen readers. With reduced motion the koi are one still picture and Pip only sits.
- **Loupe and Weft:** the frames on the sheet are one tab stop with arrow keys inside, and each is a link to its full text; the glass is only for eyes. Swatches are tabs (arrows, Home, End). The grid of tools against work is a real table. How they move and why: [MICRO-INTERACTIONS.md](MICRO-INTERACTIONS.md).
- **Nova and Cameo:** the sky turns by drag, by scroll or with the year dial, a native slider. Characters and trails repeat what the text says and are hidden from screen readers. Paper that slides over a section never keeps a focused control covered (`cameo/uncover.ts`). With reduced motion the sky is one still picture and the character a plain image.
- **Stick below the app's bars.** Whoever shows the template sets `--page-top`: write `var(--page-top,0px)` in the `top` of sticky parts and in scroll margins.
- **Contact holds a `MessageBox`** when `ui.messages` is set. Pass it a look made from the template's own tokens and one of the four send buttons. While a person writes, the template keeps still: no keys, no panning, no tilting, no advancing.
- **Do not export class strings from a `'use client'` file** for a server component to use: there they arrive as references, not text. Put them in `style.ts`.
- **Reduced motion** turns camera flights, playhead glides and card throws into jumps, removes the drifting cursor and the tilt, and skips the scramble, blur and wipe. If it changes what is drawn first, do it in CSS (`motion-safe:`, `motion-reduce:`): the server cannot know the setting (decision 163).
