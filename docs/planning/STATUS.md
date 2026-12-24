# Status

The current state of the build. Update it when a milestone starts or finishes, so anyone (or any AI model) can pick up from this file alone. Plan: [MVP-PLAN.md](MVP-PLAN.md).

## Milestones

| #   | Milestone                      | State                                                                                                    |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| 1   | Foundation                     | Done. Google and GitHub sign-in not yet tried (no keys)                                                  |
| 2   | Schema and first template      | Done, with two templates (Folio, Console) instead of one                                                 |
| 3   | Form intake and generation     | Intake done (quick form). AI generation not started: needs an Anthropic key                              |
| 4   | Editor                         | Done except section-level AI rewrite (needs the AI)                                                      |
| 5   | Publish                        | Done: address history, hold and redirect, change limit, reports, search hiding, share images             |
| 6   | CV upload                      | Done with rule-based reading. AI extraction and file storage not started                                 |
| 7   | AI interview                   | Screen only (a preview). The conversation needs the AI                                                   |
| 8   | Templates 2 to 4 and switching | Done: ten templates (Folio, Console, Canvas, Index, Reel, Deck, Ink, Nova, Alcove, Pond), with switching |
| 9   | Launch readiness               | Not started                                                                                              |

## Since the last update (11 Dec 2026)

- **Locked text in the editor:** a "Your wording" list in the sidebar, Unlock, Lock all, Unlock all, and an outline on the page. `keepLockedFields` is ready for AI regeneration.
- **Address history:** changing a published address holds the old one for 30 days and redirects it (307). 3 changes per 30 days per account. Deleting a portfolio holds its address too. Migration 0002, applied to Neon.
- **Reports:** "Report this page" under every public page, stored in `reports`. No admin screen yet (see below).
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
- **Two more templates** (24 Dec): Alcove (a chalk wall with a movable sun, carved niches and Pip the pebble) and Pond (koi, lily pads, stepping stones). Ten in all, with a fourth collection, Small worlds. **Not committed yet.**
- **Lab** (24 Dec): `/lab` collects the micro interactions. Development only. **Not committed yet.**
- **Choosing a template** (24 Dec): in the CV flow and the quick form the tiles scroll through their page like the gallery, Back and Build float in a bar that settles at the end, and Build waits for a pick. Checked in Edge from 320 to 1440px. **Not committed yet.**
- **Editor round two** (24 Dec): templates tucked behind an animated Switch template button at the end of the Design tab, a full-screen **Preview** (desktop and phone) that is the real page, and a publish key that travels, takes off and rests once everything is live. The three pieces are in `/lab`. **Not committed yet.**
- **Import from a portfolio** (24 Dec): `/app/new` offers the details of a portfolio the person already has. They check, edit and pick what comes along, choose a template, and build (`/app/new/import/<id>`). Creating is now safe to retry on every path. Replaces the unused `createPortfolioAction`. **Not committed yet.**
- **Launch list** (24 Dec): [LAUNCH.md](LAUNCH.md), in plain words, what is left before going live.
- **Keys checklist:** `docs-local/keys-and-accounts.md` (git-ignored) lists every outside service still to set up.

Verified in a real browser against Neon (11 Dec 2026), 23 checks for locks and publishing and 22 for the templates: locking on edit, unlock surviving a reload, Lock all and undo, the address change notice, the 307 from an old address, a held address refused to another portfolio, the fourth change blocked, noindex, a stored report, the share image, 404 after delete; both new templates in the gallery, preview, editor and public page, Canvas drag, Ctrl+wheel zoom, "See everything" and "Get in touch", Index click, arrow keys, hash links, no sideways scroll at 390px, reduced motion. No console errors. `pnpm check` (88 tests) and `pnpm build` pass. Test accounts were deleted.

Reel and Deck, verified the same way (21 checks): the gallery, preview and editor, Play advancing the timecode, a clip click, arrow keys, scrubbing, a card thrown by dragging, next and previous, the spread and picking from it, editing a project title in each and its save, publishing, no sideways scroll at 390px, reduced motion. No console errors.

Round of 11 Dec 2026 (night), verified the same way: Ink (cursor label, row open, copy email, doodle pad), Nova (debrief open, arrow keys, hash, Escape), the Reel timing panel (a longer clip changes the runtime, pace and length saved to the draft), Phone and Full width preview, the three tabs, both new templates edited and published, public pages at 1440px and 390px (16 checks). Visits and messages (24 checks): a first visit counted, a reload not, a second visitor counted, the owner and a bot not; empty form errors, three messages sent, the fourth in an hour refused, the address stored only as a hash; the Dashboard numbers, chart tooltip and table, mark read, archive, delete; turning messages off hides the link. No console errors.

Round of 24 Dec 2026, verified the same way (19 checks): the mood pad, Show me, the name, accent, font and shuffle on every preview, the collection filter, no sideways scroll on the gallery and preview pages at 1440, 768 and 390px, a font picked in the editor, saved, carried across four templates and shown on the public page. No console errors.

Alcove and Pond (24 Dec 2026), verified the same way: published pages at 320, 390, 768, 1024, 1440 and 1920px with normal, extreme (12 projects, 80 character name) and nearly empty content; editing and saving; the sun by pointer and keyboard, Pip, niches, pads by arrow key, drifting words, `#work-<id>` links, every word in the server HTML, reduced motion; the quick form creating a page with Alcove. No console errors. Pond draws at a steady rate in desktop Edge.

Import (24 Dec 2026), verified the same way: the offer and its counts, nothing shown to a first-time user or on the home screen, hidden sections unticked, editing, refresh, a source edited or deleted meanwhile, an older content version, 12 projects, a missing name, a lost reply with a double click (one portfolio), the limit, someone else's id, signed out, keyboard, dark, reduced motion, 320 to 1440px. The source row in the database was unchanged. Not tried on a real phone or in Safari.

Not verified: Alcove and Pond on a real phone or in Safari. The change limit refused by the server itself (only the disabled button was tried); Reel, Deck, Ink and Nova on a real phone (touch swipe on Deck) or in Safari.

## What a person can do today (11 Dec 2026)

1. Sign in with an email link (printed in the dev server terminal until a Resend key is added).
2. Create a portfolio by the **quick form** (13 questions, 3 required, a live preview card, a template picker that shows their own page) or by **uploading a CV** (scan animation, found details, questions only for what is missing, a review step).
3. Edit it **on the page itself**: click any text, add, move and remove projects, roles, highlights, skills, education and links, reorder and hide sections, switch template, pick an accent colour, undo. Everything autosaves to a draft.
4. **Publish** at `/<address>`, publish changes, change the address (the old one redirects for 30 days), hide from search engines, unpublish, or delete. The public page changes only on publish.
5. **Lock their wording**: anything they edit is kept from future AI rewrites, and they can see and unlock it.
6. Change their name in **settings**, switch light and dark.
7. Up to 2 portfolios per account, enforced on the server.

## What exists

- `@folix/schema`: content model, intake answers and the function that builds a portfolio from them, pure editing operations, field locks and the lock-keeping merge, slug rules, limits, themes. 68 tests.
- `@folix/db`: auth tables, `portfolios`, `slug_history` and `reports` tables (migrations 0001 and 0002, applied to Neon), queries for create within limit, save with conflict check, publish, unpublish, delete, public read, sitemap.
- `@folix/ai`: CV file reading (PDF and Word, type checked from file bytes) and rule-based extraction. 9 tests.
- `@folix/templates`: Folio, Console, Canvas, Index, Reel and Deck, five accent colours, the template contract and registry.
- `@folix/web`: dashboard, new portfolio chooser, quick form, CV upload, interview preview, editor, settings, public `/<slug>` pages with structured data, plus everything from the foundation and redesign.

Verified 17 Nov 2026: `pnpm check` passes (format, em-dash scan, lint, typecheck, 71 tests) and `pnpm build` passes. The whole journey was run in a real browser against the Neon database: sign in, quick form, inline edit and autosave, template switch, publish, public page in both templates, CV upload with three follow-up questions, review, dashboard with two portfolios, settings, dark mode, phone width. No page errors. Test accounts were deleted afterwards.

## To verify (needs real keys)

- [ ] Google and GitHub sign-in end to end.
- [ ] CI run on GitHub (nothing has been pushed).
- [ ] Sign-in emails through Resend. Without a key, production refuses to send sign-in links, by design.

## Next, in order

1. **AI generation** (needs an Anthropic key): write the headline, bio and projects from the intake answers, with gap reporting, merged through `keepLockedFields`. Then section-level rewrite in the editor.
2. **AI CV extraction** in place of the rules, behind the same screens.
3. **AI interview.**
4. **Launch readiness** (Milestone 9): rate limits (Upstash), Sentry, PostHog, Resend, a domain, and Vercel.

## Decisions waiting on you

- [ ] First audience (recommendation: developers, which the quick form suggestions already lean to).
- [ ] Branch setup: the repo is on `prod`; the rules assume `main` as the trunk.
- [ ] Whether to delete the original `plan/` folder, now that the plan lives at `docs/product/PLAN.md`.
- [ ] Which model to use, and the daily AI allowance (needed for step 1 above).

## Noticed, not done

- Quick form progress is kept in the browser only. Answers typed on one device do not follow the person to another. Move to `intake_sessions` when the interview needs server sessions.
- A portfolio stored in the old content shape is upgraded each time it is read until its owner saves it once. Harmless; a one-off backfill can rewrite them if it ever matters.
- The rule-based CV reader handles common layouts. Two-column PDFs and unusual headings will read less well until AI extraction.
- Reports are stored but there is no admin screen. To take a page down by hand: `update portfolios set status = 'takenDown' where slug = '<slug>';`, but the cached page can stay up until its cache expires (the `days` profile), because nothing refreshes the tag `portfolio:<slug>`. An admin action that sets the status and calls `refreshPublicPages` is the proper fix.
- The report form has a honeypot but no rate limit until Upstash is in.
- Visit counts can be inflated by a script that posts to `/api/views` with a browser user agent. Upstash rate limiting (per hashed address) would close that.
- New messages do not send the owner an email yet. With a Resend key, send one alert per message (or a daily digest) from `sendMessageAction`.
- The message limit counts by hashed network address. Behind a proxy that does not forward the visitor's address, every visitor shares one hash; check `x-forwarded-for` on Vercel.
- There is no unread count on the Dashboard nav item yet.
- Nova imports `ScrambleText` from the Index template's folder. Move it to a shared place if a third template uses it.
- After a schema change the dev server kept an old database client (fixed, decision 130). The server running during this change still holds one idle stale pool until it restarts.
- In the editor with the panel open (about 730px wide) Reel shows its narrow layout. Full width mode shows the timeline.
- What is tried on in the gallery (accent, font) is not carried into a new portfolio by "Use this template". Only the template is.
- In template tiles on a short screen, Canvas leaves a pale strip under its preview, because its height follows the screen and not the frame.
- Some templates use a skill's text as its React key, so the same skill twice in one group logs a warning in development. Import removes repeats; the editor does not.
- Canvas measures frames after load, so on a slow phone the first frame position can settle a moment after paint. Acceptable, but worth a look on real devices.
- On Vercel, attach the database pool to the function lifecycle (`attachDatabasePool` from `@vercel/functions`), as the Neon guidance recommends.
- The `pg` driver warns that `sslmode=require` will change meaning in its next major version. Switch the connection string to `sslmode=verify-full` when updating `pg`.
- The scroll stack, draggable cards and editor have been tried in Edge at 1440px and 390px, not yet on a real phone or in Safari.
