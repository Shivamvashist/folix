# Status

The current state of the build. Update it when a milestone starts or finishes, so anyone (or any AI model) can pick up from this file alone. Plan: [MVP-PLAN.md](MVP-PLAN.md).

## Milestones

| #   | Milestone                      | State                                                                                           |
| --- | ------------------------------ | ----------------------------------------------------------------------------------------------- |
| 1   | Foundation                     | Done. Google and GitHub sign-in not yet tried (no keys)                                         |
| 2   | Schema and first template      | Done, with two templates (Folio, Console) instead of one                                        |
| 3   | Form intake and generation     | Intake done (quick form). AI generation not started: needs an Anthropic key                     |
| 4   | Editor                         | Done except section-level AI rewrite (needs the AI) and the lock/unlock control                 |
| 5   | Publish                        | Partly done: publish, unpublish, delete, live page, SEO. Slug change history and hold not built |
| 6   | CV upload                      | Done with rule-based reading. AI extraction and file storage not started                        |
| 7   | AI interview                   | Screen only (a preview). The conversation needs the AI                                          |
| 8   | Templates 2 to 4 and switching | Switching done. Two templates exist; two more to design                                         |
| 9   | Launch readiness               | Not started                                                                                     |

## Since the last update (17 Nov 2026)

- **Templates tab:** every template with demo content, a full preview with accent colours, and "Use this template".
- **Projects reworked:** pointers by default, optional subsections the owner names, and a stack line with an editable label under each project and role. Existing portfolios were upgraded automatically.
- **State:** Zustand for the editor (with undo and redo), the quick form and the CV flow; TanStack Query for every client-side server call.
- **Live address check** in the publish panel.
- **Drafts are per user**, and the CV flow survives a refresh.

Verified in a real browser against Neon: the old-shape portfolio opened in the editor after the upgrade, the template choice carried from the gallery into the form, the quick form restored after a refresh, points, subsections and the stack label saved, undo and redo worked, the reserved and available address checks answered, the public page showed the new structure, and the CV flow survived a refresh. No console errors. `pnpm check` (76 tests) and `pnpm build` pass. Test accounts were deleted.

## What a person can do today (17 Nov 2026)

1. Sign in with an email link (printed in the dev server terminal until a Resend key is added).
2. Create a portfolio by the **quick form** (13 questions, 3 required, a live preview card, a template picker that shows their own page) or by **uploading a CV** (scan animation, found details, questions only for what is missing, a review step).
3. Edit it **on the page itself**: click any text, add, move and remove projects, roles, highlights, skills, education and links, reorder and hide sections, switch template, pick an accent colour, undo. Everything autosaves to a draft.
4. **Publish** at `/<address>`, publish changes, unpublish, or delete. The public page changes only on publish.
5. Change their name in **settings**, switch light and dark.
6. Up to 2 portfolios per account, enforced on the server.

## What exists

- `@folix/schema`: content model, intake answers and the function that builds a portfolio from them, pure editing operations, slug rules, limits, themes. 51 tests.
- `@folix/db`: auth tables, `portfolios` table (migration 0001, applied to Neon), queries for create within limit, save with conflict check, publish, unpublish, delete, public read, sitemap.
- `@folix/ai`: CV file reading (PDF and Word, type checked from file bytes) and rule-based extraction. 9 tests.
- `@folix/templates`: Folio and Console, five accent colours, the template contract and registry.
- `@folix/web`: dashboard, new portfolio chooser, quick form, CV upload, interview preview, editor, settings, public `/<slug>` pages with structured data, plus everything from the foundation and redesign.

Verified 17 Nov 2026: `pnpm check` passes (format, em-dash scan, lint, typecheck, 71 tests) and `pnpm build` passes. The whole journey was run in a real browser against the Neon database: sign in, quick form, inline edit and autosave, template switch, publish, public page in both templates, CV upload with three follow-up questions, review, dashboard with two portfolios, settings, dark mode, phone width. No page errors. Test accounts were deleted afterwards.

## To verify (needs real keys)

- [ ] Google and GitHub sign-in end to end.
- [ ] CI run on GitHub (nothing has been pushed).
- [ ] Sign-in emails through Resend. Without a key, production refuses to send sign-in links, by design.

## Next, in order

1. **AI generation** (needs an Anthropic key): write the headline, bio and case studies from the intake answers, with gap reporting and lock-aware merging. Then section-level rewrite in the editor.
2. **Field locks in the editor**: show which fields are locked and let the person unlock one.
3. **Slug history**: the 30-day redirect and hold when an address changes, and the change limit.
4. **AI CV extraction** in place of the rules, behind the same screens.
5. **AI interview**, then templates 3 and 4.

## Decisions waiting on you

- [ ] First audience (recommendation: developers, which the quick form suggestions already lean to).
- [ ] Branch setup: the repo is on `prod`; the rules assume `main` as the trunk.
- [ ] Whether to delete the original `plan/` folder, now that the plan lives at `docs/product/PLAN.md`.
- [ ] Which model to use, and the daily AI allowance (needed for step 1 above).

## Noticed, not done

- Quick form progress is kept in the browser only. Answers typed on one device do not follow the person to another. Move to `intake_sessions` when the interview needs server sessions.
- A portfolio stored in the old content shape is upgraded each time it is read until its owner saves it once. Harmless; a one-off backfill can rewrite them if it ever matters.
- The rule-based CV reader handles common layouts. Two-column PDFs and unusual headings will read less well until AI extraction.
- The public page has no "report" link or social image yet (Milestones 5 and 9).
- On Vercel, attach the database pool to the function lifecycle (`attachDatabasePool` from `@vercel/functions`), as the Neon guidance recommends.
- The `pg` driver warns that `sslmode=require` will change meaning in its next major version. Switch the connection string to `sslmode=verify-full` when updating `pg`.
- The scroll stack, draggable cards and editor have been tried in Edge at 1440px and 390px, not yet on a real phone or in Safari.
