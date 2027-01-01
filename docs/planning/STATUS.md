# Status

The current state of the build. Update it when a milestone starts or finishes, so anyone (or any AI model) can pick up from this file alone. Plan: [MVP-PLAN.md](MVP-PLAN.md).

## Milestones

| #   | Milestone                      | State                                                                                                                |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Foundation                     | Done. Google and GitHub sign-in not yet tried (no keys)                                                              |
| 2   | Schema and first template      | Done, with two templates (Folio, Console) instead of one                                                             |
| 3   | Form intake and generation     | Intake done (quick form). AI generation not started: needs an Anthropic key                                          |
| 4   | Editor                         | Done except section-level AI rewrite (needs the AI)                                                                  |
| 5   | Publish                        | Done: address history, hold and redirect, change limit, reports, search hiding, share images                         |
| 6   | CV upload                      | Done. Read by Gemini with a key, by our own rules without. Files are not stored                                      |
| 7   | AI interview                   | Screen only (a preview). The conversation needs the AI                                                               |
| 8   | Templates 2 to 4 and switching | Done: seventeen templates, twelve of them live in version one (five held back in code), with switching               |
| 9   | Launch readiness               | Started: legal pages, account deletion, moderation, checks and Vercel setup done. Rate limits, sessions and CSP done |

## Since the last update (11 Dec 2026)

- **Locked text in the editor:** a "Your wording" list in the sidebar, Unlock, Lock all, Unlock all, and an outline on the page. `keepLockedFields` is ready for AI regeneration.
- **Address history:** changing a published address holds the old one for 30 days and redirects it (307). 3 changes per 30 days per account. Deleting a portfolio holds its address too. Migration 0002, applied to Neon.
- **Reports:** "Report this page" under every public page, stored in `reports`.
- **Hide from search engines** switch in the publish panel, and a **share image** for every public page.
- **Public pages answer real status codes:** 404 for a missing page, 307 from an old address.
- **Two new templates:** Canvas (a draggable, zoomable design-file board) and Index (a minimal typographic catalogue). See the design system, section 9.
- **Two more templates:** Reel (a film edit with a scrubbable timeline and Play at reading pace) and Deck (paper cards to throw aside, tilt and spread). Six templates in all.
- **Fixed:** with reduced motion, sections using `Reveal` (the landing page, the template gallery) stayed invisible. They now appear without movement.
- **Reel timing:** pace (relaxed, natural, brisk) and per-clip lengths in the editor's Design tab, saved with the draft (`theme.reel`).
- **Editor:** Design, Content and Publish tabs; a toolbar with Desktop and Phone preview and a Full width mode that hides the panel.
- **Two more templates:** Ink (minimal paper page, ink cursor, doodle pad) and Nova (sci-fi HUD, radar, holographic project debriefs). Eight templates in all.
- **Visits and messages:** visit counting on public pages, "Send a message" under every public page (switchable per portfolio), and a new **Dashboard** at `/app/dashboard` with a visits chart and an inbox. Migration 0003, applied to Neon.
- **Template gallery rebuilt** (24 Dec): three collections with a filter, a mood pad, a try-on bar (name, accent, heading font, shuffle) and previews that can be looked through by moving the pointer. The editor and the quick form group templates the same way.
- **Font choice** (24 Dec): nine heading fonts and four text fonts in the editor's Design tab. Each template keeps its own fonts until the owner picks.
- **Two more templates** (24 Dec): Alcove (a chalk wall with a movable sun, carved niches and Pip the pebble) and Pond (koi, lily pads, stepping stones). Ten in all, with a fourth collection, Small worlds.
- **Lab** (24 Dec): `/lab` collects the micro interactions. Development only.
- **Choosing a template** (24 Dec): in the CV flow and the quick form the tiles scroll through their page like the gallery, Back and Build float in a bar that settles at the end, and Build waits for a pick. Checked in Edge from 320 to 1440px.
- **Editor round two** (24 Dec): templates tucked behind an animated Switch template button at the end of the Design tab, a full-screen **Preview** (desktop and phone) that is the real page, and a publish key that travels, takes off and rests once everything is live. The three pieces are in `/lab`.
- **Import from a portfolio** (24 Dec): `/app/new` offers the details of a portfolio the person already has. They check, edit and pick what comes along, choose a template, and build (`/app/new/import/<id>`). Creating is now safe to retry on every path. Replaces the unused `createPortfolioAction`.
- **Launch list** (24 Dec): [LAUNCH.md](LAUNCH.md), in plain words, what is left before going live.
- **Launch readiness, first part** (25 Dec):
  - **Moderation** at `/app/moderation` for admins: reports by page, take down with a reason, put back, take down by address. The owner sees why in the editor and on the home screen.
  - **Your data** in Settings: download everything, delete the account.
  - **Privacy policy and terms** at `/privacy` and `/terms`. The text still needs the owner's approval and a `CONTACT_EMAIL`.
  - **Landing page wording** matches what exists: no AI writing, no interview.
  - **Vercel:** build with migrations for production, database pool attached to the function lifecycle, checks on `prod` with a real Postgres.
  - **Fixed:** on a production build, the first visit to a missing, taken down or moved address answered 200. It is now 404 or 307 (decision 155).
  - Migration 0004, applied to the development database.
- **Two more templates** (25 Dec): Loupe (a whole career on one sheet of film, a glass to read it by, the full text alongside) and Weft (the name woven in cloth, a cloth per project made from its tools). Twelve in all, with a fifth collection, At a glance. How they move, what they are built with and what was ruled out: [MICRO-INTERACTIONS.md](../design/MICRO-INTERACTIONS.md). Their pieces are in `/lab`.
- **For every template** (25 Dec): sticky parts stay below the app's bars in the editor and on preview pages, sticky columns follow in gallery tiles, names are fitted with the real width of the chosen font (Loupe and Weft), and a render test covers all twelve.
- **Lighter public pages** (25 Dec): a visitor downloads the one template on the page, not all twelve (355 KB of script before, 224 to 329 KB now), and only what the owner shows leaves the server (decisions 164 and 165).
- **Fixed in Nova** (25 Dec): the debrief text and the email address were missing from the page's HTML, the counters counted hidden sections, and the page could jump while the headline's letters settled (Index too).
- **Nova rebuilt** (26 Dec): a long exposure of the night sky, drawn from the owner's own years. The old console look is gone (decision 166).
- **New template, Cameo** (26 Dec): a character says hello over the owner's name, sections slide over one another, projects pile up, and small doodles answer a press. Nine characters to choose from in the Design tab, two of them drawn after the founder. They are made with `tooling/avatars` (decisions 168 to 172, 215, 216, 241 and 242).
- **Fixed** (26 Dec): the table of tools in Weft no longer jumps when used, and Alcove's Selected work opens in place without moving out of view.
- **Fixed before launch** (26 Dec): a second production build could keep the fonts and animations of an older one. The build cache is off now (decision 173).
- **Full review** (26 Dec): the whole repo was read for faults and odd cases. What was found, what was fixed and what needs a decision: [REVIEW.md](REVIEW.md). The most important: a release could have brought back pages that were taken down, one long email address could stall the server, and an unconfirmed GitHub email could open someone else's account (decisions 174 to 185).
- **Message box in every template** (26 Dec): in the Contact section, beside the email, in each template's own look, with four animated send buttons. All of them are in `/lab`.
- **Editor saving** (26 Dec): nothing typed is lost when leaving, closing the tab or losing the connection.
- **Inbox** (26 Dec): older messages can be reached, 30 at a time.
- **Safety round before launch** (29 Dec): publishing is blocked for an owner while a page of theirs is taken down; limits on sign-in, sign-in emails, CV uploads, reports, visits, address checks and downloads, counted in our own database (migration 0005, applied to the development database); a security policy (CSP) on every page; a daily clean-up. Decisions 186 to 190.
- **Sessions** (29 Dec): people were signed out after 7 days however active they were. They now stay signed in for 30 days after their last visit, and Settings can sign out every other device.
- **Wide editor** (29 Dec): the edit screen uses the whole window (a 1440px screen shows the page at 1048px). The settings panel scrolls by itself, its status and tabs stay in reach, and its last item comes up to the middle (decision 192).
- **Vercel and search basics** (29 Dec): Node 22 and the framework are fixed in the repo, icons exist as ICO and PNG, and each page has its own address and share title. Every page was opened and reloaded on a production build (decision 193).
- **Live** (30 Dec): the app is at folix-in.vercel.app. Sign-up waits for the GitHub and Google keys.
- **See how it works** (30 Dec): a public page at `/how-it-works` plays the whole flow. An invented CV hangs in a claw over the Folix machine. The visitor drops it in, the camera follows it through the window, the scanner from the CV flow reads it, the visitor picks one of five tastes, and it becomes a full example page in that template (Ink, Cameo, Nova, Alcove or Pond). Decisions 195, 196 and 199 to 201.
- **Landing page** (30 Dec): cards no longer jump. A lamp under them follows the pointer (`LampGrid`, in `/lab`). The "Portfolio builder" label is gone. The lowest age is out of the terms and the privacy policy (decisions 197 and 198).
- **Making a portfolio, rebuilt around the machine** (30 Dec): the CV is dropped, dragged or picked into the machine, read inside it, checked, and then dressed by taste or from all templates, and the page is built on screen. The quick form has chapters and Back and Next in reach. Its pieces are listed in [MOTION-LIBRARY.md](../design/MOTION-LIBRARY.md) (decisions 202 to 204).
- **Templates improved** (30 Dec): Loupe made again and calmer, Console with a working window, Weft's selected work on phones, Nova's sunrise, and Alcove's roles no longer lie over one another. Ink and Nova lead their groups (decisions 205 to 207).
- **Two more templates** (30 Dec): Unfold, a pop-up book in 3D that the scroll turns, and Chord, a concert poster with strings to play (decisions 208 to 210).
- **Kiln and Mantle** (30 Dec): a potter's studio whose pot the visitor shapes, and an audience with a masked figure in a castle at night. Both are 3D and tell one story down the page. Seventeen templates in all (decisions 211 to 214).
- **Polish for Cameo, Mantle and Kiln** (30 Dec): characters made again or new, with more expression. The founder's two went back to their first pictures afterwards, and Butterflies was taken out (decision 241). The mask is an iron face with burning eyes, scars and rivets. It looks back and comes apart when it is held. Armour locks like a latch and the dots at the side are links. Pots turn with the scroll and a small hand turns and shapes them (decisions 215 to 222).
- **Keys checklist:** `docs-local/keys-and-accounts.md` (git-ignored) lists every outside service still to set up.

Verified in a real browser against Neon (11 Dec 2026), 23 checks for locks and publishing and 22 for the templates: locking on edit, unlock surviving a reload, Lock all and undo, the address change notice, the 307 from an old address, a held address refused to another portfolio, the fourth change blocked, noindex, a stored report, the share image, 404 after delete; both new templates in the gallery, preview, editor and public page, Canvas drag, Ctrl+wheel zoom, "See everything" and "Get in touch", Index click, arrow keys, hash links, no sideways scroll at 390px, reduced motion. No console errors. `pnpm check` (88 tests) and `pnpm build` pass. Test accounts were deleted.

Reel and Deck, verified the same way (21 checks): the gallery, preview and editor, Play advancing the timecode, a clip click, arrow keys, scrubbing, a card thrown by dragging, next and previous, the spread and picking from it, editing a project title in each and its save, publishing, no sideways scroll at 390px, reduced motion. No console errors.

Round of 11 Dec 2026 (night), verified the same way: Ink (cursor label, row open, copy email, doodle pad), Nova (debrief open, arrow keys, hash, Escape), the Reel timing panel (a longer clip changes the runtime, pace and length saved to the draft), Phone and Full width preview, the three tabs, both new templates edited and published, public pages at 1440px and 390px (16 checks). Visits and messages (24 checks): a first visit counted, a reload not, a second visitor counted, the owner and a bot not; empty form errors, three messages sent, the fourth in an hour refused, the address stored only as a hash; the Dashboard numbers, chart tooltip and table, mark read, archive, delete; turning messages off hides the link. No console errors.

Round of 24 Dec 2026, verified the same way (19 checks): the mood pad, Show me, the name, accent, font and shuffle on every preview, the collection filter, no sideways scroll on the gallery and preview pages at 1440, 768 and 390px, a font picked in the editor, saved, carried across four templates and shown on the public page. No console errors.

Alcove and Pond (24 Dec 2026), verified the same way: published pages at 320, 390, 768, 1024, 1440 and 1920px with normal, extreme (12 projects, 80 character name) and nearly empty content; editing and saving; the sun by pointer and keyboard, Pip, niches, pads by arrow key, drifting words, `#work-<id>` links, every word in the server HTML, reduced motion; the quick form creating a page with Alcove. No console errors. Pond draws at a steady rate in desktop Edge.

Import (24 Dec 2026), verified the same way: the offer and its counts, nothing shown to a first-time user or on the home screen, hidden sections unticked, editing, refresh, a source edited or deleted meanwhile, an older content version, 12 projects, a missing name, a lost reply with a double click (one portfolio), the limit, someone else's id, signed out, keyboard, dark, reduced motion, 320 to 1440px. The source row in the database was unchanged. Not tried on a real phone or in Safari.

Launch readiness (25 Dec 2026): moderation (23 checks: an ordinary account sees nothing, order, text shown as text, a report arriving meanwhile, 404 at once, the owner cannot undo it, both ways back, losing the role), download and deletion (24 checks, including a lost reply), landing, legal and login pages from 320 to 1440px (21 checks). On a production build: status codes on the first visit, all ten templates, old addresses, share image, security headers, sitemap. The GitHub checks were rehearsed on a clean copy with an empty Postgres, and so was the Vercel build command. The checks have since passed on GitHub too. Not run on Vercel itself.

Loupe and Weft (25 Dec 2026), verified in Edge, and used by hand in WebKit (Safari's engine) and Firefox: published pages at 320, 390, 768, 1024, 1440 and 1920px with ordinary, extreme (12 projects, 12 roles, 80 character name) and nearly empty content, and with everything hidden; all five accents; six font choices; editing and saving; the three ways to create a portfolio; gallery tiles, preview pages and the lab; mouse, touch and keyboard; links to a project and Back; reduced motion; no JavaScript; no WebGL. No console errors.

All twelve on a production build with an empty database (25 Dec 2026): 19 checks of status codes, redirects, headers and the sitemap; every word there with and without JavaScript and with reduced motion; nothing hidden in the page's source, looked for in 24 pages; layout shift under 0.03; links to a project land where they did before the split. Opened in WebKit and Firefox as well.

Nova and Cameo (26 Dec 2026), verified in Edge and used by hand in WebKit and Firefox: published pages from 320 to 1920px with ordinary, extreme and nearly empty content; editing and saving; the avatar picker; gallery, preview and lab; mouse and keyboard; reduced motion. The fixes in Weft and Alcove were used by hand in Edge.

Not verified: Loupe, Weft, Alcove, Pond, Nova and Cameo on a real phone or in Safari itself. The change limit refused by the server itself (only the disabled button was tried); Reel, Deck and Ink on a real phone (touch swipe on Deck) or in Safari.

- **The app has its own frame** (30 Dec): a sidebar with Portfolios, Dashboard, Messages and Templates, the theme and the account at its foot, a top bar with the account, and pages up to 1536px wide. It folds to icons, and on a phone it is a tab bar. Decisions 223 to 226.
- **Dashboard rebuilt** (30 Dec): 7, 30 or 90 days, visits and messages against the days before, best day, a larger chart, the latest messages and every page beside the others.
- **Messages page** (30 Dec): a list and a reading pane at `/app/messages`, with search, order, filters (inbox, unread, archived, one page), mark all as read, and undo for archiving. No migration was needed. Decision 227.
- **Portfolios and settings** (30 Dec): cards show the real page, and settings has one row per subject.
- **Landing page** (30 Dec): the Folix machine stands in the hero, and dropping the CV leads into the tour at the reading. Someone who is signed in sees "Continue to dashboard". Decisions 230 and 231.

- **CV reading made again** (30 Dec): columns, wrapped dates, groups of skills, more links, tools per job and links of projects are kept, and long points are no longer cut. With `GEMINI_API_KEY` set, Google Gemini reads the file, and what it returns is checked against the text. Decisions 232 to 237. Migration 0006, applied to the development database.
- **Lists to choose from** (30 Dec): the page and order filters in Messages use a `Select` of our own, in light, dark, by keyboard and by touch (decision 243).
- **Unpublished changes** (30 Dec): a dot on Publish, a note with an Update key on every tab, and a mark on the portfolio card. "Publish updates automatically" is a switch in the Publish tab. Decisions 238 to 240.

Verified on a production build in Edge (30 Dec 2026): the dot, the note and its height, undo, updating, what a visitor sees before and after, the switch, one publish for two edits, 15 seconds, no publish while typing, leaving, closing the tab, a refused update, the daily run, another account refused, and an unpublished page staying down. Five CV layouts (one column, two columns, a side column, dates in a narrow column, Word) read by our own rules, three of them through to a portfolio. A refused Gemini key falls back to our rules and is logged. Gemini, with a real key: a short CV, and a long one with two columns and stacked dates, came out complete. The same long CV took between 14 and 42 seconds; at 50 our own rules take over. Not verified: Safari, Firefox and a real phone.

- **Opening a portfolio** (30 Dec): it shows the page as visitors see it, live and working. The settings lie under a cover, and pressing it starts the editing with a light that spreads from the press. "Done editing" goes back (decision 247).
- **Launch screen** (30 Dec): after the building animation a new portfolio gets its address in the address bar of its own window, and one large key publishes it. Its colour floods the screen, the address stands there in full, and the sheet lifts off the live page (decision 248). In `/lab`.
- **Editing on a phone** (30 Dec): the settings are a drawer from the bottom, closed, half or full, with undo, the tabs and Done always in reach (decision 249).
- **Light template lists** (30 Dec): the gallery shows pictures and wakes one page at a time, and the template step builds the owner's page near the screen only, with a loading state for each (decisions 244 to 246). The names above a template preview have arrows.
- **Fixed** (30 Dec): the red border of a wrong address goes around the whole field, and an address that is taken comes with others to try.
- **3D pages no longer stop the browser** (30 Dec): Mantle, Kiln and Unfold are made in steps, for the owner and for every visitor (decision 250).

Verified on a production build in Edge (30 Dec 2026): looking, editing and going back at 320, 390, 768, 1024, 1440 and 1920 px, with no sideways scroll and nothing editable while looking; all 17 templates both ways; the launch at the same widths, in a low window and with reduced motion; publishing, "Not now", Escape, reload and Back, which does not build again; the drawer by touch. With a processor four times slower, scrolling the gallery to the bottom blocked the page for 17.8 seconds before and 0.05 now, with 350 KB of script instead of 813. In the template step the longest stop while scrolling is 0.33 seconds. Not verified: Safari, Firefox and a real phone.

- **Ready for the admin panel** (30 Dec): a signed API with figures over time, AI use and cost, accounts, bans, takedowns, templates on and off, reports and a log that can only grow. The panel is a repository of its own, Master-Control: every Folix screen is built, and bans, takedowns, templates, AI prices and reports can be changed from there (31 Dec, tried on this computer only). Checking the API against the panel found four mistakes, now fixed: putting a page back twice gave an error, a page of another account gave the wrong one, dismissed reports were missing from a person's history, and nothing said whether a page can be put back. Plan: [ADMIN-PLAN.md](ADMIN-PLAN.md). How it works: [admin-api.md](../engineering/admin-api.md). Decisions 251 to 262.
- **Bans** (30 Dec): signed out everywhere, pages offline, and a notice with the reason on the sign-in page.
- **Templates that are switched off** (30 Dec): pages wear Ink, and the owner is told on the card and in the editor, also while it is open.
- **Figures about Folix itself** (30 Dec): visits, active people, sign-ups and pages, collected from the day this goes live. The privacy policy and the terms say so. Migration 0007, applied to the development database.
- **Planned only:** notifications, plans, prices and payments (ADMIN-PLAN, sections 5 and 6).

Verified on a production build in Edge (30 Dec 2026): about 65 requests to the API (no signature, a stranger's key, old and future times, another site, a cookie, three copies at once, a changed and a too large body, a read key that tries to change something); a takedown and a ban seen by a visitor at once, and both undone; a banned person refused at a sign-in link; a template switched off under an open editor, on the card, in the gallery, the picker and the tour, at 1440 and 390 px, light and dark. Not verified: the ban with Google and GitHub sign-in (no keys yet; it is the same check).

- **Launch version one** (1 Jan 2027, on `pre-prod`): the list is [LAUNCH-V1.md](LAUNCH-V1.md).
  - **Twelve templates** are live. Reel, Unfold, Chord, Kiln and Mantle are held back in code (decision 263).
  - **Safety round:** limits on every action, a ceiling on what costs money, a closed sign-in door, a PDF reader that can be stopped, cleaner text (decisions 264 to 268). Tried out against a production build with about 45 hostile requests.
  - **Snappy tabs:** Portfolios, Dashboard, Messages and Templates open in 35 to 120 ms with no loading screen, measured on a production build on this computer (decisions 269 and 270). Visits, messages and the unread count refresh by themselves.
  - **Portfolio cards** rebuilt, with an Edit button that opens with editing on (decision 271).
  - **Premium without a price** ([PREMIUM-PLAN.md](PREMIUM-PLAN.md), decisions 272 to 277): five templates, more portfolios, no Folix line and 90 days of visits need a pass. Checked in a browser, and the server refuses by itself. `pnpm premium:give <email> <month|quarter>` gives a pass by hand.
  - **Own addresses** ([addresses.md](../engineering/addresses.md), decisions 278 to 282): a subdomain with one switch, and a person's own domain with the lines to copy, a check every 30 seconds and a proof of who owns it. Off until `PAGES_DOMAIN` and `VERCEL_DOMAINS_TOKEN` are set. Tested with a stand-in for DNS and Vercel: **try one real domain before selling it**.
  - **A switch for premium** (2 Jan 2027, decisions 288 to 291): `NEXT_PUBLIC_PREMIUM`, off unless it is `on`. What it does: [environment.md](../engineering/environment.md).
  - **Master Control must copy the contract again** before it gives a pass: its log would not know the new actions `passGiven` and `passEnded`.
  - **Final review** (decisions 283 to 287, migration 0010): a second, independent read found ten faults in the premium and address parts, none of them a blocker, and all are fixed. The three that mattered: a domain that was added and then removed before it was live stayed in our Vercel project; a live domain that stopped working stayed the main address for search engines; and a premium template could be published for free while it was switched off. Also new: the first screen offers both ways to begin, and the editor's panel no longer lies under the sidebar on tablets.
  - **How it was checked:** on production builds with a private test database, and once with an empty one: 18 screens at 7 widths (320 to 1920 px), keyboard, reduced motion, light and dark, every premium gate, passes by the admin API and by script, and own addresses. Vercel and DNS were played by a stand-in.
- **Waitlist** (2 Jan 2027): `/waitlist`, with the machine, the tour with an ending of its own, and a form that goes into the slot and comes back as a ticket. Migration 0008. A counter on the machine shows how many people are on the list (decision 300), and the address it writes to was attacked and tightened (decision 299). How to read the entries: [numbers.md](../engineering/numbers.md).
- **Different visitors** (2 Jan 2027): counted per day, per month and ever, by area and source. Not in the admin panel yet.

## What a person can do today (11 Dec 2026)

1. Sign in with an email link (printed in the dev server terminal until a Resend key is added).
2. Create a portfolio by the **quick form** (13 questions, 3 required, a live preview card, a template picker that shows their own page) or by **uploading a CV** (scan animation, found details, questions only for what is missing, a review step).
3. Edit it **on the page itself**: click any text, add, move and remove projects, roles, highlights, skills, education and links, reorder and hide sections, switch template, pick an accent colour, undo. Everything autosaves to a draft.
4. **Publish** at `/<address>`, publish changes, change the address (the old one redirects for 30 days), hide from search engines, unpublish, or delete. The public page changes only on publish.
5. **Lock their wording**: anything they edit is kept from future AI rewrites, and they can see and unlock it.
6. Change their name in **settings**, switch light and dark, download their data, delete the account.
7. Up to 2 portfolios per account, 10 with a pass, enforced on the server.

## What exists

- `@folix/schema`: content model, intake answers and the function that builds a portfolio from them, pure editing operations, field locks and the lock-keeping merge, what may reach a visitor, slug rules, limits, themes. 117 tests.
- `@folix/db`: auth tables, `portfolios`, `slug_history`, `reports` and `rate_limits` tables, queries for create within limit, save with conflict check, publish, unpublish, delete, public read, sitemap, rate limits, clean-up. 26 tests on a Postgres in memory.
- `@folix/ai`: CV file reading (PDF and Word, type checked from file bytes) and rule-based extraction. 15 tests.
- `@folix/templates`: seventeen templates in five collections, five accent colours, the font choices, the template contract and registry. 350 tests.
- `@folix/web`: dashboard, new portfolio chooser, quick form, CV upload, interview preview, editor, settings, public `/<slug>` pages with structured data, plus everything from the foundation and redesign.

Verified 17 Nov 2026: `pnpm check` passes (format, em-dash scan, lint, typecheck, 71 tests) and `pnpm build` passes. The whole journey was run in a real browser against the Neon database: sign in, quick form, inline edit and autosave, template switch, publish, public page in both templates, CV upload with three follow-up questions, review, dashboard with two portfolios, settings, dark mode, phone width. No page errors. Test accounts were deleted afterwards.

## To verify (needs real keys)

- [ ] Google and GitHub sign-in end to end.
- [x] CI run on GitHub: passed on 25 Dec 2026, on the push of `3055b2c` to `prod`.
- [ ] Sign-in emails through Resend. Without a key, production refuses to send sign-in links, by design.

## Next, in order

1. **AI generation** (needs an Anthropic key): write the headline, bio and projects from the intake answers, with gap reporting, merged through `keepLockedFields`. Then section-level rewrite in the editor.
2. **AI CV extraction** in place of the rules, behind the same screens.
3. **AI interview.**
4. **Launch readiness** (Milestone 9), what remains: Sentry, PostHog, Resend, a domain, and Vercel. See [LAUNCH.md](LAUNCH.md).

## Decisions waiting on you

- [ ] First audience (recommendation: developers, which the quick form suggestions already lean to).
- [ ] The six open questions at the top of [REVIEW.md](REVIEW.md).
- [ ] Approve the privacy policy and terms (see [LAUNCH.md](LAUNCH.md) for what was assumed).
- [ ] Whether to delete the original `plan/` folder, now that the plan lives at `docs/product/PLAN.md`.
- [ ] Which model to use, and the daily AI allowance (needed for step 1 above).

## Noticed, not done

- Quick form progress is kept in the browser only. Answers typed on one device do not follow the person to another. Move to `intake_sessions` when the interview needs server sessions.
- A portfolio stored in the old content shape is upgraded each time it is read until its owner saves it once. Harmless; a one-off backfill can rewrite them if it ever matters.
- The rule-based CV reader handles common layouts. Two-column PDFs and unusual headings will read less well until AI extraction.
- Visit counts can still be inflated a little by a script: 120 visits an hour from one network are counted.
- New messages do not send the owner an email yet. With a Resend key, send one alert per message (or a daily digest) from `sendMessageAction`.
- The message limit counts by hashed network address. Behind a proxy that does not forward the visitor's address, every visitor shares one hash; check `x-forwarded-for` on Vercel.
- Admins are not told when a report arrives. They have to look at `/app/moderation`. With Resend, send an email for the serious reasons.
- After a schema change the dev server kept an old database client (fixed, decision 130). The server running during this change still holds one idle stale pool until it restarts.
- On a window near 1024px the editor's page is about 630px wide with the panel open, so templates show a narrow layout there. Hide panel gives them the full width.
- What is tried on in the gallery (accent, font) is not carried into a new portfolio by "Use this template". Only the template is.
- Canvas measures frames after load, so on a slow phone the first frame position can settle a moment after paint. Acceptable, but worth a look on real devices.
- The `pg` driver warns that `sslmode=require` will change meaning in its next major version. Switch the connection string to `sslmode=verify-full` when updating `pg`.
- Weft weaves its cloth in WebGL only. Without it the cloth is shown as flat colours.
- The scroll stack, draggable cards and editor have been tried in Edge at 1440px and 390px, not yet on a real phone or in Safari.
