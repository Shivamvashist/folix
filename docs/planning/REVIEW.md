# Review of the whole repo (26 Dec 2026)

Everything found in a full review: server, database, app, templates and tooling. 110 entries, 102 fixed, 8 open. The open ones need a decision or an account, and are listed first.

**Levels.** Blocker: must not go live. Major: a person loses work, privacy or a feature. Minor: wrong in some cases. Nit: tidiness.

## Questions for the owner

Until there is an answer, the app does what the last column says.

| #   | Question                                                                | Recommended                                                    | Today                                         |
| --- | ----------------------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------- |
| 1   | After a page is taken down, may its owner publish others? (S15)         | No, not until an admin puts it back                            | They may                                      |
| 2   | Should a new page show the owner's email? (A7)                          | No, the owner switches it on. The message box works either way | Off                                           |
| 3   | Keep sign-in limits in the database, so they hold across servers? (S26) | Yes, one small table                                           | Per server                                    |
| 4   | How long to keep the hashed address of a message's sender? (S37)        | One day                                                        | For good                                      |
| 5   | Should the bio hold paragraphs? (A35)                                   | Yes, later                                                     | One paragraph                                 |
| 6   | In Weft, should Contact follow the order the owner picks? (T25)         | Leave it last, it is the end of the cloth                      | Last                                          |
| 7   | Reel's J, K and L keys (T32)                                            | Keep, they do nothing while typing                             | Kept                                          |
| 8   | A print version of the pages? (T37)                                     | Later                                                          | None                                          |
| 9   | A strict browser security policy (CSP): before launch or soon after?    | Before opening to everyone                                     | Not there. LAUNCH.md and decision 45 disagree |
| 10  | When two tabs disagree, offer "keep mine" as well as "reload"?          | Later                                                          | Reload only                                   |

Waiting on an account: a limit on CV uploads (S36) and on views and reports, both with Upstash.

## Server and database

| #   | Level   | Where                           | What happened                                                                                                                   | What was done                                                                   |
| --- | ------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| S1  | Blocker | `schema/message.ts`             | One very long "email" in the public message form could keep the server busy for a long time.                                    | Length is checked first, and the pattern never sees a long text. Tested.        |
| S2  | Blocker | `turbo.json`, `[slug]/page.tsx` | A new release could bring back pages that were taken down, unpublished or deleted, because real pages were stored in the build. | The build is never reused and stores no real page. Decision 174.                |
| S3  | Blocker | `server/auth/auth.ts`           | Someone with an unconfirmed GitHub email could sign in to another person's account.                                             | Accounts are joined only when both sides confirmed the address. Decision 175.   |
| S4  | Major   | `ai/cv/read-cv-file.ts`         | A small Word file that unpacks to gigabytes could stop the server.                                                              | Unpacking stops at 5 MB. Tested.                                                |
| S5  | Major   | `ai/cv/extract-from-text.ts`    | Specially written CV text could keep the server busy.                                                                           | Text and lines are cut before they are searched.                                |
| S6  | Major   | `db/queries/portfolios.ts`      | When the reply to a save got lost, the editor said "changed in another tab" and refused every later save.                       | Saving the same thing twice counts as saved. Tested.                            |
| S7  | Major   | `publish-portfolio.action.ts`   | Publishing from an old tab could put a version online that was not on the screen.                                               | Publish names the version it means. A different one is refused. Decision 178.   |
| S8  | Major   | `[slug]/page.tsx`, share image  | A hidden About text could be read in the page's description and share image.                                                    | Both use only what visitors may see.                                            |
| S9  | Major   | `app/robots.ts`                 | A portfolio at an address starting with "app" or "login" was hidden from search engines.                                        | Only our own pages are listed.                                                  |
| S10 | Major   | `login-form.tsx`                | An expired sign-in link gave no explanation.                                                                                    | The sign-in page says what happened.                                            |
| S11 | Major   | `ai/cv/extract-from-text.ts`    | The CV reader took the domain of an email, or "Socket.io", for a website.                                                       | Only real addresses count.                                                      |
| S12 | Major   | `schema/text.ts`                | Invisible characters or half an emoji made saving fail.                                                                         | Text is cleaned and cut by whole characters in one place.                       |
| S13 | Major   | `db/queries/engagement.ts`      | The limit of 3 messages an hour could be passed by sending many at once.                                                        | Messages of one sender are counted one after the other.                         |
| S14 | Major   | `db/queries/publishing.ts`      | One account could reserve any number of addresses by publishing and deleting.                                                   | At most 10 released addresses in 30 days. Decision 176.                         |
| S15 | Major   | Moderation                      | An owner can copy a page that was taken down into a second portfolio.                                                           | **Open, question 1**                                                            |
| S16 | Major   | `db/queries/moderation.ts`      | Many false reports could push real ones off the list.                                                                           | Pages are ordered by the most harmful reason, a few reports each. Tested.       |
| S17 | Major   | Dashboard                       | Messages past the newest 100 could not be reached.                                                                              | 30 at a time, with "Show older messages".                                       |
| S18 | Major   | `packages/db`                   | No database code had tests.                                                                                                     | 20 tests on a real Postgres in memory. Decision 180.                            |
| S19 | Minor   | `db/queries/publishing.ts`      | Two people could claim an address at the same moment.                                                                           | Checked again after it is claimed.                                              |
| S20 | Minor   | `schema/message.ts`             | A visitor's email could add hidden recipients to the owner's reply.                                                             | Such addresses are refused.                                                     |
| S21 | Minor   | `server/engagement/visitor.ts`  | With IPv6 one visitor counts as endlessly many.                                                                                 | Only the network part counts. Tested.                                           |
| S22 | Minor   | Messages, reports               | A repeated request stored the same message or report twice.                                                                     | Stored once. Tested.                                                            |
| S23 | Minor   | Delete                          | A successful delete could show an error.                                                                                        | Already gone counts as done.                                                    |
| S24 | Minor   | `server/auth/auth.ts`           | Sign-in tokens were readable in the database.                                                                                   | Encrypted or hashed.                                                            |
| S25 | Minor   | `db/queries/account.ts`         | Deleting an account could leave a sign-in link that still worked.                                                               | All links for the address go, whatever the capitals.                            |
| S26 | Minor   | `server/auth/auth.ts`           | Sign-in limits are kept per server, not together.                                                                               | **Open, question 3**                                                            |
| S27 | Minor   | Database, email                 | A stuck service could hold a request for minutes.                                                                               | Time limits: 20 seconds and 10 seconds.                                         |
| S28 | Minor   | `src/env.ts`                    | Half a pair of keys was accepted silently.                                                                                      | The app refuses to start and names the missing one.                             |
| S29 | Minor   | Publish                         | A page without a name could go online.                                                                                          | A name is needed.                                                               |
| S30 | Minor   | Share image                     | Addresses with no page still had a share image.                                                                                 | Answers 404.                                                                    |
| S31 | Minor   | Sign-in                         | Signing in again always led to the home screen.                                                                                 | People come back to the page they were on.                                      |
| S32 | Minor   | Moderation                      | The list showed the draft's name, not the one visitors see.                                                                     | Shows the published name.                                                       |
| S33 | Minor   | Moderation                      | Taking down by an old address found nothing.                                                                                    | Follows the address to its page.                                                |
| S34 | Minor   | `schema/url.ts`                 | A very long link was cut into a broken one.                                                                                     | Left out, and the person is told.                                               |
| S35 | Minor   | `ai/cv/read-cv-file.ts`         | Memory of read PDF files was not given back.                                                                                    | Released after reading.                                                         |
| S36 | Minor   | CV upload                       | No limit on uploads per person.                                                                                                 | **Open**: needs Upstash                                                         |
| S37 | Minor   | Messages                        | The sender's hashed network address is kept for good, though it is needed for an hour.                                          | **Open, question 4**                                                            |
| S38 | Minor   | Sitemap                         | Pages came in no fixed order, so past 5,000 some could drop out at random.                                                      | Newest first.                                                                   |
| S39 | Minor   | Dead code                       | Unused functions, exports and types.                                                                                            | Removed. The unused column `target_role` stays: removing it takes two releases. |
| S40 | Nit     | CI                              | Nobody checked packages for known security problems.                                                                            | A step in CI. The 7 problems found, all in development tools, are fixed.        |
| S41 | Major   | `packages/schema`               | Every visitor downloaded a checking library (Zod, 111 KB before compression) that a public page never uses.                     | Split, so it stays out. Found in the production build.                          |

S numbers are shared by findings that two reviews made: A4, A12, A16, A22 and A29 are S6, S9, S10, S17 and S7.

## App

| #   | Level | Where              | What happened                                                                                  | What was done                                                  |
| --- | ----- | ------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| A1  | Major | `editable-ui.tsx`  | Typed text counted as saved before it was.                                                     | Every keystroke counts, as one undo step.                      |
| A2  | Major | `use-autosave.ts`  | Leaving the editor within a second lost the last change.                                       | Saved on leaving, hiding or closing the tab.                   |
| A3  | Major | `schema/edit.ts`   | One field that was too long blocked every later save, without saying which.                    | The field says so at once, and the rest saves.                 |
| A5  | Major | Editor             | A failed save was easy to miss, above all on a phone.                                          | A notice that stays in view, with what to do.                  |
| A6  | Major | Editor on touch    | Item buttons were invisible but still worked, the bin included.                                | Visible, and large enough for a finger.                        |
| A7  | Major | Quick form         | The account's email was public unless the owner switched it off, against our own text.         | Off unless the owner switches it on. Decision 177, question 2. |
| A8  | Major | Intake             | An answer that was too long failed at the very end and could wipe the draft.                   | Checked on Continue. The draft stays.                          |
| A9  | Major | Quick form         | Answers about a project without a name disappeared.                                            | Those questions are skipped.                                   |
| A10 | Major | CV review          | Education and work points went online without being shown first.                               | Both can be checked and changed.                               |
| A11 | Major | Header             | On a phone there was no way to the Dashboard or Templates.                                     | A menu. Decision 183.                                          |
| A13 | Major | Error page         | "Try again" did not try again.                                                                 | It does. A page for errors in the outer frame was added.       |
| A14 | Major | Sign out           | Personal details stayed in the browser.                                                        | Cleared. Decision 182.                                         |
| A15 | Minor | Sign in, sign out  | Without a connection the buttons stayed stuck.                                                 | An error, and another try.                                     |
| A17 | Minor | Editor             | When a session ended, the edit and the place were lost.                                        | The text stays, with a link to sign in.                        |
| A18 | Minor | Editor             | The save status could stick after an undo.                                                     | Fixed.                                                         |
| A19 | Minor | Editor             | A failed save was never tried again.                                                           | Tried again by itself once online, or by button.               |
| A20 | Minor | Inbox              | Times could differ between server and browser, and had no year.                                | One format, with the year.                                     |
| A21 | Minor | Several screens    | A long text without spaces broke narrow screens.                                               | Wraps.                                                         |
| A23 | Minor | CV flow            | Two steps had no way back.                                                                     | Back, and "Use a different file".                              |
| A24 | Minor | Creating           | The back button could make a second portfolio.                                                 | The finished form does not open again.                         |
| A25 | Minor | Quick form         | A double press skipped a question.                                                             | One press, one step.                                           |
| A26 | Minor | Intake             | Links that were not addresses vanished without a word.                                         | The person is told on Continue.                                |
| A27 | Minor | Intake             | The chosen template got lost between the ways to start.                                        | It comes along.                                                |
| A28 | Minor | Addresses          | Names with accents gave odd suggestions (`jose-pe-rez`).                                       | Accents are dropped. Tested.                                   |
| A30 | Minor | Publish panel      | Unpublish happened at one press.                                                               | Asks first. A copy link was added.                             |
| A31 | Minor | Locked text        | The editor described AI rewriting that does not exist yet.                                     | New wording.                                                   |
| A32 | Minor | Choices            | Groups of choices ignored the arrow keys.                                                      | They work.                                                     |
| A33 | Minor | Flows              | Keyboard focus got lost between steps.                                                         | Moves to the new step.                                         |
| A34 | Minor | Typing             | Enter in Japanese or Chinese input sent the form.                                              | Ignored while composing.                                       |
| A35 | Minor | Bio                | The bio cannot hold paragraphs.                                                                | **Open, question 5**                                           |
| A36 | Minor | Landing page       | With reduced motion the server and the browser drew different pages.                           | One hook, `use-media-query.ts`.                                |
| A37 | Minor | Editor             | Small faults: an empty undo step, clip seconds, Ctrl+Z after a checkbox, the name in settings. | Fixed.                                                         |
| A38 | Nit   | Repeated code      | The same small helpers existed several times.                                                  | One of each.                                                   |
| A39 | Nit   | Dead code          | Unused component, variant, font and sample text.                                               | Removed.                                                       |
| A40 | Nit   | Wording            | "Dashboard" where the portfolios are meant.                                                    | Corrected.                                                     |
| A41 | Major | Reel in the editor | On a phone the whole editor could be pushed sideways.                                          | Fixed. Found while testing.                                    |

## Templates

| #   | Level | Where                               | What happened                                                                        | What was done                                                 |
| --- | ----- | ----------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| T1  | Major | Reel                                | Typing in a clip could be lost when it became active.                                | The clip is no longer rebuilt.                                |
| T2  | Major | Canvas                              | The board flew away when a field was clicked.                                        | Moves only when the field is out of view.                     |
| T3  | Major | Nova                                | A longer contact section lost contrast against the dawn.                             | The dawn has a fixed height.                                  |
| T4  | Major | Canvas                              | On touch screens the browser and the board both moved.                               | Only the board.                                               |
| T5  | Major | Reel, Deck                          | Keys worked in previews nobody was using.                                            | Previews ignore them.                                         |
| T6  | Major | Ink, Nova, Cameo                    | The tools of a role were not shown, or could not be added.                           | Shown.                                                        |
| T7  | Major | Pond                                | Emoji and joined scripts broke into pieces.                                          | Whole characters, and whole words where letters join. Tested. |
| T8  | Major | All                                 | Long names were cut on phones.                                                       | They wrap or shrink.                                          |
| T9  | Minor | Reel, Deck, Ink                     | A broken link ending stopped the page.                                               | Ignored.                                                      |
| T10 | Minor | Several                             | Links to one project did not land there.                                             | They do.                                                      |
| T11 | Minor | Several                             | Long email addresses were cut.                                                       | They wrap.                                                    |
| T12 | Minor | Several                             | Without availability a lone dot was left.                                            | Gone.                                                         |
| T13 | Minor | Several                             | "at" stood alone when a role or company was missing.                                 | Only between two texts.                                       |
| T14 | Minor | Public pages                        | Empty items and sections were published.                                             | Left out.                                                     |
| T15 | Minor | Cameo                               | The head froze after the graphics chip reset.                                        | Drawn again.                                                  |
| T16 | Minor | Weft                                | The same could cover the name.                                                       | The plain name shows, then it is woven again.                 |
| T17 | Minor | Cameo, Pond, Ink                    | Movement ran on off screen, and Ink's ribbon could not be stopped.                   | Stops out of view. Ink has a pause button.                    |
| T18 | Minor | Reel                                | Playback jumped after a hidden tab.                                                  | Goes on where it was.                                         |
| T19 | Minor | Several                             | Sticky parts and links landed under the app's bars (T19, T20).                       | They stay below.                                              |
| T21 | Minor | Canvas                              | The list marked the wrong frame, and the opening flight ignored the hand (T21, T22). | Both fixed.                                                   |
| T23 | Minor | Several                             | Emoji in initials broke, and repeated words gave warnings (T23, T24).                | Both fixed. Tested.                                           |
| T25 | Nit   | Weft                                | Contact is always last, whatever order the owner picks.                              | **Open, question 6**                                          |
| T26 | Minor | Ink, Reel                           | Faint text was too faint to read.                                                    | Darker or lighter.                                            |
| T27 | Minor | Deck, Reel, Cameo                   | Keyboard focus got lost.                                                             | Stays or moves along.                                         |
| T28 | Minor | Ink                                 | The pointer vanished over fields.                                                    | Stays.                                                        |
| T29 | Minor | Console                             | The word "folix" linked to nowhere, and phones hid the availability (T29, T30).      | Fixed.                                                        |
| T31 | Minor | Canvas, Folio, Index, Reel, Console | Headings were missing or doubled for screen readers.                                 | One title per page. Tested.                                   |
| T32 | Nit   | Reel                                | J, K and L act without a modifier key.                                               | **Open, question 7**                                          |
| T33 | Minor | Tests                               | Editing, thin content and other scripts had no tests.                                | 248 tests now.                                                |
| T34 | Nit   | Repeated code                       | The same helpers existed in several templates.                                       | Shared.                                                       |
| T35 | Minor | Nova                                | The sky could stick to the pointer.                                                  | Lets go.                                                      |
| T36 | Minor | Several                             | "Nowhere" as a period read as "now".                                                 | Whole words only.                                             |
| T37 | Nit   | All                                 | Pages have no print version.                                                         | **Open, question 8**                                          |

## Looked at and fine

- Every query for signed-in people filters by owner. Admin rights are read from the database.
- The portfolio limit and the address limit hold when requests arrive together.
- Text from people and links are shown safely. No secret is in the repo.
- Security headers, reserved addresses, migrations against the schema, the data download.

## How it was checked

- `pnpm check` and a production build.
- On the production build, in Edge: the whole journey from quick form and CV to publishing, messages, sign-out and back; losing the connection; two tabs.
- All thirteen templates on the production build in Edge, WebKit (Safari's engine) and Firefox, at desktop and phone size. The message box was used in all thirteen in Edge.
- Not checked: a real phone, Safari itself, Google and GitHub sign-in, real email, and several servers at once.
