# Micro-interactions

What we follow when something on a page answers a pointer, a finger or a scroll, and what we build it with. Written from the research done for the Loupe and Weft templates (December 2026), and added to with Nova and Cameo. The rules for the app itself are in [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md), section 6.

## Rules

1. **Say something true.** A movement should show what a thing is made of or how two things relate. In Weft, resting on a tool lights its stripe in the cloth. In Loupe, resting on a skill picks out the frames that used it. If it only decorates, make it smaller or leave it out.
2. **Answer at once.** Feedback starts in the same frame. Small changes take 120 to 250 ms with an ease-out curve. Only one large moment per screen may take longer (the cloth being woven, about 1.7 seconds).
3. **Press means press.** Things that are pressed give: scale 0.95 to 0.97, never more. Nothing grows from zero; start at 0.9 or above.
4. **Springs are for things held in the hand,** or that follow one: the glass, the button, the cloth. Everything else eases.
5. **Movement starts where the hand is.** The dark page spreads from the lamp switch, a poke pushes threads away from the finger.
6. **Interrupting is always fine.** A new choice takes over from wherever the last movement had got to.
7. **Rest is the normal state.** Nothing draws while it is off the screen, in a hidden tab or lying still. No idle loops in these two templates.
8. **A finger covers what it touches.** On touch the glass is dragged from anywhere on it and tapped to open, and the frame under it is always a plain link.
9. **Nothing depends on it.** Every word is in the page's HTML, every action has a keyboard route, and with reduced motion each piece is simply shown finished.
10. **Nothing moves away from the hand.** What was just pressed stays where it was, and what is under the pointer does not slide out from under it. Alcove's work list and Weft's table of tools both broke this once.

## What we build with

| Tool                                                  | Used for                                                          | Notes                                                                                                                                                                  |
| ----------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CSS transitions                                       | Hover, press, focus, reveal                                       | First choice. `transform` and `opacity` only, plus colours                                                                                                             |
| [Motion](https://motion.dev/docs/react-upgrade-guide) | Springs, drag, scroll-linked movement                             | Installed. `useScroll` runs on the browser's own scroll timeline where it can                                                                                          |
| [NumberFlow](https://number-flow.barvian.me/)         | Counters that roll                                                | Installed                                                                                                                                                              |
| View transitions                                      | One large change of the whole page, such as the lamp              | [In every major browser](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available). Always check it exists, and change the page either way |
| CSS `position: sticky`                                | Sections that slide over one another, cards that pile up          | Cameo's whole opening and ending. No scroll listener, so nothing can lag. Take care that focus never lands under the paper                                             |
| A variable font's width axis                          | Letters that grow while the line keeps its length                 | Only a linear axis works (Anybody). Set the width on the server so nothing jumps                                                                                       |
| A depth map in a small shader                         | A picture that turns like a solid head                            | Cameo. Blur the map at hard edges, or they tear when turned                                                                                                            |
| A small WebGL shader                                  | Cloth                                                             | One shared context for the whole page: [browsers cap how many can be live](https://groups.google.com/a/chromium.org/g/graphics-dev/c/fmNedEEAYpA) and drop the oldest  |
| Container units (`cqw`)                               | A drawing that is exactly the same at two sizes (sheet and glass) | Not `em`: Chrome will not set relative sizes below 6 px                                                                                                                |

Looked at and left out: GSAP, Three.js, Rive and Lenis (a lot of code for what the list above already does), and ready-made effect collections such as React Bits, Magic UI and Aceternity (their effects are on many sites already, and a template has to feel like nobody else's). [`corner-shape`](https://developer.mozilla.org/en-US/docs/Web/CSS/corner-shape) is not in every browser yet.

## Drawing on a canvas or with WebGL

- Cap the pixel density at 2 and the whole canvas at about 4 million pixels.
- Draw on demand, not in a loop: when seen, when touched, when resized.
- What changes too slowly to see each step is not drawn in every frame. Weft's brushed nap takes ten seconds to fade: it is drawn 12 times a second and then not at all.
- A preview is a full page shrunk with a transform. Draw for the pixels that are really shown, not for the size of the page. Only a pattern finer than about 1.5 pixels is drawn larger and shrunk once with smoothing, because it would shimmer otherwise (`cloth-view.ts`).
- Keep the real text in the page underneath. The cloth traces the heading where the browser laid it out, so if WebGL is missing the heading is what people see.

## The send buttons

| Button | What it does                                                                                                                    | Used by                   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Fold   | The button is a sheet of paper. It folds and flies off as a letter                                                              | Cameo, Index, Ink, Loupe  |
| Stamp  | The button is an envelope. The stamp lands with a thump, then a postmark with the real date                                     | Alcove, Deck, Folio, Weft |
| Pull   | The button is a slingshot. Draw the stone back and let go, or simply press. It circles the target until the message has arrived | Canvas, Nova, Pond        |
| Signal | The button is a signal lamp. It taps out the writer's name in Morse until the message has arrived                               | Console, Reel             |

- **It is a submit button first.** A click, Enter, a screen reader or voice control sends at once. Drawing the stone back is an extra, never the only way.
- **The ending waits for the server.** Nothing says "sent" before the message has arrived. If it fails, the text is still there to send again.
- **Reduced motion** keeps the states and leaves out the flight, the thump and the tapping.

## Other browsers

- Try a template in WebKit (Safari's engine) and Firefox too, not only in Edge or Chrome. Playwright installs both on Windows. It does not replace an iPhone, but it finds most differences.
- A repeating gradient with `oklch` colours needs `in srgb` (`repeating-linear-gradient(180deg in srgb, ...)`). Without it Firefox draws every stripe one pixel wide.
- A timer that acts later must ask what is true then, not remember what was true when it started. Loupe's glass went back to the wrong frame because of that.

## Ideas checked for originality

Before Loupe and Weft we looked for close relatives of each idea and dropped the ones that had them: a [watch dial](https://contra.com/p/OOQ7Mocv-calibre-a-resume-template-you-can-take-apart) and [clock](https://www.awwwards.com/sites/petrillo-studio), a [metro map](https://www.framer.com/marketplace/templates/transit-cv/), a [contour map](https://tympanus.net/codrops/?p=112156), [floors of a building](https://www.framer.com/marketplace/templates/formtecture/) and a [panel of knobs](https://www.framer.com/community/gallery/so-many-knobs/). Magnifying glasses exist over photographers' contact sheets, but we found none over a whole career set as text, and no portfolio woven from its owner's own tools.

Not used yet, still free as far as we could find: a hanging mobile whose pieces balance, a music score with strings to pluck, and pop-up paper buildings.

## Read more

- [Invisible details of interaction design](https://rauno.me/craft/interaction-design), Rauno Freiberg
- [Practical animation tips](https://emilkowal.ski/ui/7-practical-animation-tips) and [great animations](https://emilkowal.ski/ui/great-animations), Emil Kowalski
- [Balancing information density](https://blog.logrocket.com/balancing-information-density-in-web-development/), LogRocket
- [Scroll-driven animations reach every browser](https://www.infoq.com/news/2026/12/firefox-159-scroll-animations/), InfoQ
- [How to read a weaving draft](https://www.gistyarn.com/blogs/how-to-weave/how-to-read-a-weaving-draft), Gist Yarn
- [How microfiche is laid out](https://www.loc.gov/marc/bibliographic/bd007h.html), Library of Congress
- [Why Atkinson Hyperlegible looks the way it does](https://www.printmag.com/type-tuesday/atkinson-hyperlegible-next-applied-design/), PRINT
