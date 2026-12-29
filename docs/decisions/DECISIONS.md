# Decisions

Every major decision, as a plain list, newest section last. One line each: what was decided, then why. When a decision is reversed, do not delete it: strike it through and add the new one with a date.

A decision belongs here when it is hard to reverse, when someone would otherwise ask "why is it like this?", or when it settles an open question from the plan.

## Product (from the product plan, 17 Nov 2026)

1. Folix stores one master profile of facts per user, and every portfolio is a written, styled view of it. This makes template switching, a second portfolio and exports cheap.
2. The AI never invents facts. It rewrites and structures what the user gave, and reports gaps instead of guessing.
3. User edits always win. An edited field is locked against regeneration until the user unlocks it.
4. Three intake paths (form, CV upload, AI interview) all end in the same master profile.
5. Maximum 2 portfolios per user, each with its own globally unique slug.
6. Edits go to a draft. The public page changes only on Publish.
7. A changed slug redirects for 30 days and cannot be claimed by anyone else during that time.
8. Public pages live at `/<slug>` on one domain (path style) for v1. Subdomains are not built.
9. No custom HTML, CSS or scripts in portfolios.

## Stack (from the product plan, 17 Nov 2026)

10. One full-stack Next.js app in TypeScript, no separate backend service. One client and no heavy background work do not justify a second deploy.
11. PostgreSQL on Neon, not MongoDB. Slugs need unique constraints, the portfolio limit needs transactions, and JSONB covers document-style content.
12. Drizzle as the ORM. Zod for validation, with one schema shared by forms, the database JSON and AI output.
13. Better Auth for sign-in (Google, GitHub, email magic link), stored in our own Postgres. No passwords.
14. Vercel AI SDK with a Claude model. The provider can be swapped in one place.
15. Cloudflare R2 for files, ~~Upstash Redis for rate limits~~ (replaced by decision 187), Resend for email, Vercel for hosting, Sentry and PostHog for monitoring.
16. The form path is built end to end before the CV and interview paths.

## Repository and tooling (17 Nov 2026, Milestone 1)

17. One repository as a pnpm workspace with Turborepo: `apps/web`, `packages/{schema,db,ai,templates}`, `tooling/{eslint-config,tsconfig}`.
18. Workspace packages export TypeScript source and are compiled by Next.js. No package build step, so there is nothing to keep in sync.
19. Shared dependency versions live in the pnpm catalog, so every package uses the same TypeScript, Zod, Vitest, ESLint and Drizzle.
20. TypeScript stays on 5.x and ESLint on 9.x for now, although 7.x and 10.x exist. The Next.js 16 toolchain and its lint config target these versions. Revisit when Next.js moves.
21. lint-staged is pinned to 16.x because 17.x needs Node 22.22 or later and the development machine runs 22.20.
22. Prettier settings match the Vinco project: single quotes, trailing commas, 110 columns. Tailwind classes are sorted by the Prettier plugin.
23. No em-dashes anywhere in the repo. A script and a lint rule enforce it.
24. All source files are kebab-case, including components. This matches shadcn/ui and Next.js conventions and avoids case problems between Windows and Linux.
25. Named exports only, except where a framework requires a default export. Enforced by lint.
26. Tests sit next to the code as `<module>.test.ts`, run by Vitest.
27. Conventional Commits, enforced by commitlint. Trunk-based development on `main` with short-lived branches and squash merges.
28. The quality gate is one command, `pnpm check`: format, em-dash scan, lint, typecheck, tests. CI runs it, verifies migrations match the schema, and builds.
29. Lint rules are written to enforce the rules in `docs/rules`, so documentation and enforcement cannot drift apart.
30. Docs live in `docs/` in sub-folders: `product`, `planning`, `rules`, `design`, `engineering`, `decisions`.

## Application architecture (17 Nov 2026, Milestone 1)

31. Environment variables are read and validated in one file, `apps/web/src/env.ts`. `process.env` anywhere else is a lint error. Packages never read env.
32. The env file is `apps/web/.env.local` (not the repo root), because Next.js reads it there. Drizzle's config loads the same file.
33. The database driver is `pg` (node-postgres) with a connection pool, not Neon's HTTP driver. The 2-portfolio limit and slug claims need interactive transactions, and `pg` also works against any local Postgres.
34. Drizzle maps camelCase TypeScript fields to snake_case columns automatically (`casing: 'snake_case'`).
35. Auth tables are plural (`users`, `sessions`, `accounts`, `verifications`) and keep the text ids the auth library generates. Our own tables will use database-generated UUIDs.
36. Each sign-in method switches on only when its keys are present. Without a Resend key, magic links print to the server console in development.
37. The same verified email on Google and GitHub is one account (account linking is on for those two providers).
38. `requireUser()` is the one authorisation check. Every signed-in page, server action, route handler and data function calls it. A layout check is never relied on.
39. Server actions return one shape, `ActionResult`, with a fixed set of error codes. They throw only for bugs.
40. Mutations are server actions. Route handlers are only for streaming, uploads, callbacks and public endpoints.
41. Next.js 16 Cache Components and Partial Prefetching are on (the framework defaults for new apps). Anything that reads the request renders inside a Suspense boundary.
42. Internal links are typed (`typedRoutes`) and come from `ROUTES`. No path string literals.
43. A test fails if a top-level app route is not in the reserved slug list, so a portfolio can never shadow an app page.
44. Slugs are 3 to 30 characters: lowercase letters, digits and single hyphens, not starting or ending with a hyphen.
45. Security headers are set for all responses from Milestone 1. A Content Security Policy is added before launch, at Milestone 9.
46. ~~No global client state library. Server data stays on the server, URL state in the URL, and local state in components. Add a store only when a concrete feature needs one.~~ Replaced by 94 and 95.
47. No end-to-end tests until Milestone 5, when there is a full journey to test. Integration tests against a real Postgres start at Milestone 2.

## Design (17 Nov 2026, Milestone 1)

48. UI primitives come from shadcn/ui on Base UI (the CLI's current default), added per component as needed.
49. ~~The look: warm paper background, ink text, one ultramarine brand colour. Bricolage Grotesque for display, Geist for body, Geist Mono for labels.~~ Replaced by 63 and 64.
50. Components use colour roles (`bg-brand`, `text-muted-foreground`), never raw colours. Hex values and arbitrary colour classes are a lint error.
51. ~~Dark mode follows the system setting through CSS only. No toggle and no script, so there is no flash. A manual toggle can be added later.~~ Replaced by 65.
52. Marketing copy lives in `content/marketing.ts` as data. Section components hold layout only.
53. Marketing copy describes only what the product does. No invented numbers, customers or quotes. Sample content is labelled as an example.
54. The hero illustration is built from markup, not a screenshot, so it stays sharp, themed and light.

## MVP plan (17 Nov 2026)

55. The MVP is the nine milestones in `docs/planning/MVP-PLAN.md`. Everything in the plan's "later" list is out of scope.
56. The published state is a full snapshot of content, template and theme, not content alone. Otherwise a draft theme change would restyle the live page.
57. Locks are enforced by a merge function in code after the model responds, never by instructing the model.
58. Stored content documents carry a `version` field so their shape can change later without a risky bulk migration.
59. The content schema has no field for phone numbers or street addresses, so CV data of that kind cannot reach a public page.
60. A `reports` table is added to the plan's eight tables, for the report link.
61. AI output streams over a route handler and is saved once, when a complete and validated result arrives. No background job system in the MVP.
62. Working defaults until decided otherwise: first audience is developers; 5 generations and 30 rewrites per user per day; 3 slug changes per 30 days; generate-before-sign-up is deferred to the end of Milestone 9.

## Redesign (17 Nov 2026)

63. The visual concept is an edited page: struck-out words, highlighter strokes and handwritten margin notes. Folix is an editor, so the interface looks like good editing.
64. Colours are ink and bone paper with one highlighter lime as the brand colour, used as a background with ink text on it. Lime is too light to read as text on paper, so text accents use a separate darker role, `brand-text`. Caveat is added as the handwriting font.
65. Light and dark themes with a manual toggle. The choice is stored in the browser and applied by a small inline script before paint, so there is no flash. Without a saved choice the system setting is used.
66. Motion uses the `motion` library for what CSS cannot do: drag with spring-back, scroll-linked transforms and in-view reveals. Simple entrances and loops stay in CSS. Everything respects reduced motion.
67. Decorative draggable cards are draggable only with a mouse or trackpad. On touch screens dragging would hijack page scrolling.
68. The "how it works" section is a pinned, scroll-driven card stack. With reduced motion it becomes a plain list of the same cards, and the steps are always present as text for screen readers and search engines.
69. The marketing header and the app header are the same floating pill, so the product feels like one place.
70. The footer has no social links and no newsletter form until there is something real behind them.
71. The landing page carries structured data (WebSite, Organization, SoftwareApplication, HowTo), a generated social image and a web manifest.

72. The landing page style is the system for the whole product. It lives in shared blocks (`Panel`, `PageHeader`, `Highlight`, `Struck`, `Note`, `IconTile`, pill `Button`), shown together at `/styleguide`. New screens are built from these, not from one-off markup.
73. The sample profile in illustrations is named Shivam, and the footer credits the site to Shivam.

## Neon (17 Nov 2026)

74. The database is the Neon project linked through the Neon CLI, on the `production` branch, in Singapore. Only Postgres is switched on.
75. Neon's hosted auth service stays off. Better Auth runs inside the app with its own tables, as decided in 13.
76. The Neon CLI writes env to the repo root, the app reads `apps/web/.env.local`, and `pnpm env:sync` copies the database variables across.
77. App traffic uses the pooled connection. Migrations use the direct connection when it is set.

## Templates, editor and intake (17 Nov 2026)

78. Two templates ship first, deliberately opposite: Folio (editorial, light, serif) and Console (dark, terminal-style). The plan had one; two make template switching real from the start.
79. A template renders every editable text through a `ui` object it is given. The public page gets plain markup, the editor gets editable fields, so editing happens on the real page and templates contain no editor code.
80. Templates size themselves with container queries, not the browser width, so the same template looks right in the editor, in the picker preview and on the public page.
81. Template fonts (Fraunces, JetBrains Mono) load only on pages that show a template.
82. Portfolio owners pick from five fixed accent colours. Each has a fill, a text-on-fill and a text colour for light and dark pages, so every combination stays readable. No free colour input.
83. Every intake path (quick form, CV, later the interview) produces the same answers, and one tested function turns them into a portfolio. The server builds the content from the answers, so a client can never send content the answers do not support.
84. What a person types during intake is stored as theirs but unlocked. Editing a field in the editor locks it against regeneration.
85. Only name, role and a one-line summary are required. Everything else can be skipped, and empty sections start hidden, so a thin profile still makes a clean page.
86. Quick form progress is kept in the browser for now, not in `intake_sessions`. Revisit when the interview needs server-side sessions.
87. An uploaded CV is read in memory and never stored. File storage (R2) waits until images are added. The file type is checked from its first bytes.
88. Until AI extraction exists, the CV is read with plain rules that only copy text that is there. Phone numbers and street addresses are never read. Whatever is required and missing is asked as a question, and the review step cannot be skipped.
89. `unpdf` is pinned to 1.9.x, because 2.x needs Node 24 and the development machine runs 22.
90. The editor autosaves about a second after the last change, never runs two saves at once, and refuses a save if the draft changed elsewhere since it was loaded (compared on `updatedAt`), so no tab silently overwrites another.
91. Publishing saves the draft first, then freezes content, template and theme into the snapshot, so what goes live is exactly what is on screen.
92. Public pages are cached per address and refreshed when the owner publishes, unpublishes or deletes.
93. On phones the app header shows a settings icon instead of the navigation pills.

## State, projects and templates tab (17 Nov 2026)

94. Zustand holds client state that several parts of a screen edit or that must survive a refresh: the editor's working draft with undo and redo, the quick form draft, and the CV flow. One store per screen instance, never a module-level singleton.
95. TanStack Query handles every call the browser makes to the server: autosave (retried once on a dropped connection), publish, unpublish, delete, create, CV upload, profile save, and the live address check. Page data is still read on the server.
96. The query provider sits around page content, below the app header. Around the header it broke hydration on every /app page.
97. Saved drafts in the browser are keyed by the user's id, so two accounts in one browser never see each other's answers.
98. The quick form draft is kept in local storage. The CV flow is kept in session storage only, so nothing read from a CV outlives the browser tab.
99. Projects no longer have fixed Problem, Approach and Outcome. A project has a title, a stack line, pointers, and optional subsections the owner names. The plan's "case studies" differentiator becomes "projects told your way": pointers by default, a full story when the owner wants one.
100.  Projects and roles both have a stack line under their title, with an editable label ("Stack", "Tools", "Built with"). Templates set it apart from the story below it.
101.  Content is now version 2. Version 1 documents are upgraded when read: Problem, Approach and Outcome become subsections with those headings, so nothing written is lost and locks are kept. A document is saved in the new shape the next time it is saved.
102.  The quick form asks "What did you do?" (one point per line) and "What changed?" instead of three fixed questions. The outcome becomes the last point.
103.  New items start empty, with a hint shown only in the editor. Empty points and subsections never reach a public page.
104.  A Templates tab shows every template with the same demo content, a full preview with accent colours, and "Use this template", which carries the choice through the chosen intake path.
105.  The publish panel checks an address live while the owner types (`GET /api/slugs/availability`). The unique constraint still decides a race at publish time.
106.  The editor shows locked text. "Your wording" in the sidebar lists every locked field by its place on the page ("Project: Checkout, point 2"), with Unlock, Lock all and Unlock all, and a switch that outlines locked text on the page. Empty fields are never locked.
107.  `keepLockedFields(previous, next)` in `@folix/schema` is the one place regeneration will respect locks: locked text is kept, items are matched by id, and an item the new draft drops is kept if it holds a lock. Enforced in code, as rule 5 says.
108.  Changing a published address holds the old one for 30 days. Nobody else can take it, and it redirects to the new address with a temporary (307) redirect while the page is published. Deleting a portfolio holds its address the same way.
109.  An owner may change a published address 3 times in 30 days. Taking back your own held address ends its hold early but still counts as a change, so swapping back and forth cannot get round the limit.
110.  Anyone can report a public page (spam, impersonation, scam, offensive, other) without signing in. No reporter identity is stored. A honeypot field drops simple bots, and a page stops taking reports at 25 open ones. Takedown is manual for now.
111.  An owner can hide a page from search engines (`noindex`). The page stays public at its address.
112.  Each public page has its own share image, drawn from the name, role, headline and accent.
113.  The public page reads its address outside Suspense and lists published pages in `generateStaticParams`, so a missing page answers 404 and an old address a real 307, not a client redirect. It sets `instant = false`, because blocking there is intended.
114.  "Made with Folix" and "Report this page" sit in a footer the app renders under every public page, not inside templates.
115.  Two new templates. **Canvas:** the portfolio as a design file, frames on a dotted board that visitors drag, zoom and fly between, with a frames list, minimap, and a cursor with the owner's name. On a phone it is a plain stack of frames. **Index:** a typographic catalogue, a numbered list on the left and one open entry on the right, with deep links, arrow keys and a text scramble on project titles. On a phone it is an accordion.
116.  Templates may include small client components for interaction, given server-rendered nodes, never functions. All content is in the server HTML either way.
117.  Template motion uses `motion` (springs, shared layout) and `@number-flow/react` (animated counters). Heavier options (WebGL shaders, 3D, smooth-scroll libraries) were left out: the public page has a performance budget, and a portfolio has to read well on a cheap phone.
118.  Instrument Serif is added for the Index template's display type, loaded like the other template fonts.
119.  Two more templates. **Reel:** the portfolio as a film edit, with clips on story, work, roles and skills tracks, a viewer that cuts between them, a scrubbable playhead and Play. Each clip lasts as long as its text takes to read (about 200 words a minute), so the runtime is the real reading time. On narrow screens it is a list with a pinned progress strip. **Deck:** the portfolio as paper cards on a felt table tinted by the accent. Visitors throw the top card aside (it slides back under the stack), the card leans towards the pointer, and "Spread the cards" deals them all out. The contact card is printed in the accent.
120.  Fonts used by only one template (Archivo for Reel, Young Serif for Deck) are not preloaded, so other templates' pages do not download them.
121.  `Reveal` renders the same markup with reduced motion and just skips the movement. Rendering different markup there broke hydration and left revealed sections invisible for those visitors.

122.  Reel timing is owner adjustable and stored in the theme (`theme.reel`): a reading pace (relaxed, natural or brisk: about 2.6, 3.4 or 4.6 words a second) and optional fixed lengths per clip, 3 to 60 seconds, keyed by clip id. Automatic length is words at the pace plus 2 seconds, kept between 4 and 24. `planReel` in `@folix/templates` is the one plan used by both the template and the editor panel, so the list in the editor always matches what plays. Lengths for clips that no longer exist are dropped on save.
123.  The editor sidebar has three tabs (Design, Content, Publish) under the save status. Tabs stay mounted and are only hidden, so a half typed address survives switching. A toolbar above the page offers a Desktop or Phone (390px) preview and a Full width mode that hides the panel, so wide layouts (Canvas, Reel's timeline) can be edited as visitors see them.
124.  Two more templates, eight in all. **Ink:** one short page of warm paper set in Newsreader, a signature stroke under the name, hairlines that draw in, projects as rows that open in place, a drifting skills ribbon, copy email with a splash, a doodle pad whose ink fades, and a custom ink cursor that names the action over links (mouse only, never in the editor or with reduced motion). **Nova:** a mission console in deep space set in Oxanium, a gradient star field and a drifting perspective grid, glass HUD panels that power on as they arrive, live UTC clock and counters, a skills radar with a sweep, and projects that open as a holographic debrief (arrow keys, Escape, `#work-<id>`).
125.  Visits are counted per page per UTC day in `portfolio_views`. The public page sends one beacon per browser session (`POST /api/views`). The owner's own visits, clients that look automated and visits to unpublished pages are not counted. Nothing about the visitor is stored.
126.  Visitors can message a page's owner from a "Send a message" link in the public footer (a native dialog). Name and message are required, email optional. Messages are stored in `messages`. The sender's network address is kept only as a keyed HMAC (key derived from the auth secret), used to allow 3 messages an hour per sender; a page accepts 40 a day. Both limits are checked in one transaction with the page row locked. A honeypot drops simple bots.
127.  Owners can turn messages off per portfolio (`accepts_messages`, on by default) in the Publish tab. It takes effect on the live page at once, without publishing again.
128.  A Dashboard at `/app/dashboard` shows visits (last 30 days against the 30 before, all time, a daily column chart with a table view, filterable by page) and the inbox (read, unread, archive, restore, delete, reply by email). The home at `/app` is unchanged and its route key is now `ROUTES.appHome`; `ROUTES.dashboard` is the new page.
129.  A `chart` colour role for data marks, validated with the dataviz checks: 3:1 against the card and inside the lightness band, in both schemes.
130.  In development only the database pool is kept on `globalThis`; the drizzle client is rebuilt on each reload. A client kept across reloads caches column names, so a new column failed until the server restarted.
131.  Templates are grouped into collections: **Quiet pages** (Folio, Index, Ink), **Made to touch** (Canvas, Deck), **After dark** (Console, Reel, Nova). Each template is in exactly one. The group, a short mark and a mood position live in the registry, and the gallery, the editor and the intake picker all read them from there.
132.  The template gallery is a place to try things, not a list: a mood pad (drag a dot between still and playful, warm and technical, and the closest template is named), a try-on bar that puts a name, accent and heading font on every live preview at once, a shuffle button, and cards that show further down the page as the pointer moves down them. Nothing tried on is saved. Previews mount only when they are near the screen.
133.  Owners can choose a heading font (nine) and a text font (four). The choice is `theme.fonts`, optional, from fixed lists in `packages/schema`. Missing means the template's own font, so existing portfolios look the same and a new template can bring its own default. The template root sets `--t-heading` and `--t-body`, and the font tokens in `globals.css` read those first.
134.  No template font is preloaded. A page downloads only the fonts its text uses.
135.  Two more templates, ten in all, in a new collection, **Small worlds**. **Alcove:** a chalk wall lit by one sun, set in Gabarito. Projects are niches with layered paper scenes, roles are thick steps, skills are keys, and the contact button really goes down. Visitors can move the sun, which turns every shadow (it starts at their own time of day). A pebble named Pip watches the pointer, naps and hops. **Pond:** words afloat on still water, set in Hedvig Letters Serif. Koi swim on a canvas underneath and come for crumbs, projects are lily pads that flower, roles are stepping stones, skills drift away from the pointer, a depth line is the navigation, and contact is a fishing float.
136.  Each new template brings its own interactive pieces and shares none with the others. They are collected at `/lab`, a developer page that answers 404 in production. It imports from `@folix/templates/lab`, which nothing else may use.
137.  The frames that hold a live template (editor, template preview) clip with `overflow: clip`, not `hidden`. `hidden` makes a scroll container, which stops `position: sticky` inside a template.
138.  The demo person is always **Shivam**: example content, the gallery's starting name, placeholders and test data. The gallery no longer starts with the account's own name.
139.  No template is chosen for the person at the end of an intake flow, unless they came from "Use this template". Build stays disabled until they pick. Saved drafts from before this keep their answers and lose only the automatic pick.
140.  Back and build sit in one bar that floats at the bottom of the screen and settles into the page at the end of the list. It names the chosen template and shows errors, so neither can be off screen. The CV flow and the quick form share it (`TemplateStep`), and share the gallery's scroll-through preview (`usePreviewPeek`).
141.  The editor's preview is a real page, `/preview/<portfolio id>`, shown in a frame over the whole screen. It renders the saved draft exactly as the public page would, so screen height, scrolling and the phone layout are true, which a copy drawn inside the editor could not promise. Only the owner can open it, and visits to it are not counted. It is the only page that may be framed, and only by Folix itself (`X-Frame-Options: SAMEORIGIN`; everything else stays `DENY`).
142.  In the Design tab the list of templates is closed until **Switch template**, the last thing in the tab, is pressed. Accent and fonts are changed often, the template rarely.
143.  The publish button shows whether there is anything to publish: it rests down as "Everything is live" while the live page matches the draft, and rises with the next edit. The match is worked out on the server when the editor opens, by comparing the draft with the published snapshot. Its progress words are the real steps (saving the draft, then going live), held for at least 1.3 seconds.
144.  A new portfolio can start from one the person already has: a quiet row under the three paths on `/app/new`, shown only when there is something to import, and never on the home screen. There is no separate stored profile yet. The portfolios are the record, so there is no second copy to fall out of step, and deleting a portfolio really deletes its details.
145.  Import copies portfolio content in full, with wording and locks. It does not go through the intake answers, which hold fewer projects, one skill group and three links and would drop the rest. The rules are pure functions in `packages/schema/src/import.ts`, and the server applies them again before saving.
146.  Everything in an import can be edited or left out before it is used. Sections the owner hides on the source page start unticked. The source is only read: it can be edited or deleted while the copy is being reviewed. If it was edited, the person chooses between its latest details and their own changes.
147.  The browser makes the new portfolio's id for every intake path. A request sent twice (a lost reply, a retry) finds the first one and creates nothing more, even at the limit.
148.  Moderation lives at `/app/moderation`, for admins only. The role is a column on `users` that Better Auth does not know about, so no request can set it. It is read from the database each time, so losing it works at once. It is given and taken with `pnpm admin:grant <email>` and `pnpm admin:revoke <email>`, never in the app.
149.  A takedown keeps the published snapshot and closes the page's reports. The owner sees the reason, keeps the draft, and cannot publish or unpublish their way out of it. An admin ends it in one of two ways: put the same page back (it was a mistake), or let the owner publish again (the old snapshot is dropped).
150.  Deleting an account removes everything in one transaction. The only thing left is each address, held for 30 days with no link to the person (`slug_history.user_id` is null), so nobody can pose as them. The person types "delete" to confirm. The download is one JSON file from `/api/account/export`.
151.  The privacy policy and terms are content in `src/content`, checked against what the code really stores. Until `CONTACT_EMAIL` is set they say they are a draft and stay out of search. A change to what is stored must change the policy in the same commit.
152.  The public site promises only what exists. The landing page shows the form, the CV upload and import, not AI writing or the interview. Put those words back when the features ship.
153.  `prod` is the live branch and the trunk. Checks run on pushes to `prod` and `main`, and on pull requests, with a real empty Postgres so every migration is applied from zero.
154.  On Vercel the build applies migrations first, and only for production (`scripts/vercel-build.mjs`). Preview builds never touch a database schema. If a migration fails, the build fails and the old version stays up.
155.  `/<slug>` sets `ensureStatic = 'navigation'`. Without it, production sent the empty shell first, so the first visit to a missing, taken down or moved address got a 200 instead of a 404 or 307 (decision 113 was only checked in `next dev`, which does not show this). The first visitor to a page now waits for the finished page; everyone after gets the stored one.
156.  Two templates, Loupe and Weft, in a fifth collection, "At a glance": pages that show everything in one view and reward a closer look. Both ideas were checked against existing templates first, and five others were dropped because close relatives exist ([MICRO-INTERACTIONS.md](../design/MICRO-INTERACTIONS.md)).
157.  Weft's cloth is a hand-written WebGL shader, not an image or a library. One shared context weaves every cloth on the page and copies it to ordinary canvases, because browsers limit live contexts. The real heading stays in the page underneath and is what people see without WebGL.
158.  A project's cloth is made from its own tools: one stripe per tool, wider for longer names, with the weave picked by position. Nothing is stored; the same content always gives the same cloth.
159.  Loupe's sheet is the same drawing laid out twice, small and large, in container units. The glass shows the large one, so it is sharp text and not a scaled picture. The copy is added in the browser only, so the page's HTML carries each word once at full size and once on the sheet.
160.  Preview tiles move sticky columns along by hand (`use-sticky-in-preview.ts`), because a preview is moved by a transform and nothing in it can stick.
161.  The app's own bars cover the top of the window in the editor and on preview pages. Whoever shows a template says how much in the CSS variable `--page-top`, and templates add it to the `top` of sticky parts and to scroll margins. On a published page nothing sets it.
162.  Every template is rendered in a test with example, full and nearly empty content and with each section hidden, and the test looks for every word in the HTML. It found two gaps in Nova on the first run (the debrief text and the email address), now closed.
163.  What reduced motion changes in the first paint is written in CSS (`motion-safe:`, `motion-reduce:`), not with `useReducedMotion`. The server cannot know the setting, so React finds a difference and builds that part of the page again in front of the visitor. The hook is right for what happens later: springs, presses, effects.
164.  A public page downloads the code of its own template and no other. Turbopack puts whatever a server component can reach into one file, dynamic import or not, so `public-template.tsx` is a client component with one `next/dynamic` per template. The script on a page went from 355 KB to between 224 and 329 KB, and a new template no longer makes the others heavier.
165.  The price of decision 164 is that the content travels to the browser as data, where anyone can read it. `toPublicContent()` in `@folix/schema` first takes out hidden sections, an email address that is switched off, and the marks for AI-written and locked text. Its result has a type of its own, so uncleaned content does not compile there, and a test compares every template drawn from both.
166.  Nova is rebuilt as a long exposure of the night sky. Each role and project is one star trail, as long as the years it lasted, turning around one star that stands still. The page is one night and ends at dawn. It replaces the glass panels, brackets and radar, which looked like any other science fiction page. The sky is computed from the owner's own dates, so nothing on it is made up; undated work gets no trail.
167.  Alcove's "Selected work" opens a niche in place without moving what the person is looking at. Something may grow below the hand, never push the thing just pressed out of view.
168.  Cameo, the thirteenth template: a character says hello over the owner's name, and sections slide over one another like paper. All of that is CSS `position: sticky`, not scroll code, so it is as smooth as the browser's own scrolling and works without JavaScript.
169.  Cameo's greeting is set in Anybody because its width axis is linear (50 to 150%). The server can work out the width that fills the line exactly, and letters can grow under the pointer while the line keeps its length.
170.  The twelve characters are our own, modelled in code and rendered with Blender (`tooling/avatars`). The app ships only the pictures: a face, a depth map and a mask, about 125 KB per character. One small shader turns the head and moves the eyes, so no 3D library reaches a visitor. Without WebGL or with reduced motion it is a plain picture.
171.  Two of the characters, Shades and Bucket hat, are drawn after the founder at their own request. No photograph is stored in the repository. A new portfolio starts with Quiff; the demo page shows Bucket hat. The choice is `theme.avatar`, from a fixed list.
172.  `/avatars` is a reserved address. Its pictures are kept by browsers for a day and then checked in the background, so a character that is drawn again reaches returning visitors on their next visit after that day.

173.  Turbopack's file cache is off for `next build` (`turbopackFileSystemCacheForBuild`). On a second build it returned a stylesheet with the new classes but the theme of an older build, so Cameo, Loupe and Weft lost their fonts in production while everything looked right in development. Vercel restores that cache between deploys. Nothing is lost: here a full build without it takes about half a minute, less than with it.

## Review and message box (26 Dec 2026)

174. A production build is never taken from Turborepo's cache and stores no real portfolio. Either could put a page back online that had been taken down, unpublished or deleted. This replaces the part of decision 113 that listed published pages at build time: the first visit now makes the page.
175. No sign-in provider is "trusted" to join accounts. An account is joined only when the provider says the email is confirmed.
176. An account can release at most 10 addresses in 30 days (`SLUG_RELEASES_PER_WINDOW`), counting deleted portfolios. Without it one person could hold any number of addresses.
177. A new portfolio does not show the owner's email. They switch it on. The message box works either way.
178. Publishing names the version on the screen. If another tab has saved a newer one, the server refuses and says so.
179. A message box sits in the Contact section of every template, beside the email, and replaces the line at the bottom of the page. That line still opens a dialog when Contact is hidden. The owner's switch turns off both.
180. Database code is tested on PGlite, a real Postgres in memory, with the real migrations. No server or Docker is needed.
181. Four send buttons, shared by the thirteen templates: Fold (paper that becomes a letter), Stamp (an envelope), Pull (a slingshot) and Signal (the writer's name in Morse). Each is an ordinary submit button first, so a click, Enter or a screen reader sends at once. They live in `packages/templates/src/message` and can be tried in `/lab`.
182. Signing out clears unfinished forms from the browser, because the next person at that computer could read them.
183. On phones the app's pages are in a menu in the header, not a bar at the bottom: the editor needs that space.
184. A signed-out visitor to a page in the app returns to that page after signing in. Only our own addresses are followed.
185. Zod does not reach visitors. What a public page needs from `packages/schema` lives in files without it (`message-rules.ts`, `theme-options.ts`, `safe-url.ts`). It saved 111 KB of script on every public page.
186. While a page is taken down, its owner cannot publish anything, and cannot delete that page. A copy, or deleting and starting over, would be a way round the takedown. Their other live pages stay up and are shown to the admin, who can take those down too. Deleting the whole account is still allowed.
187. Rate limits are counted in our own Postgres (`rate_limits`, 29 Dec 2026), not in Upstash. One statement counts and checks, so all servers share one count, and there is one service less to run. Sign-in, CV uploads, address checks, reports, visits and downloads use it. The limits are in `server/rate-limit/rate-limit.ts`. Replaces the Upstash part of decision 15. Revisit if counting ever slows the database down.
188. A session lasts 30 days and moves on when the app is used, at most once a day. The browser asks for it (`KeepSignedIn`), because a page cannot set the cookie while it renders: before, the database moved on, the cookie did not, and people were signed out after 7 days in the middle of using the app. Settings can sign out every other device.
189. The security policy (CSP) allows this site only, in every direction, and refuses `eval` and inline event handlers. `'unsafe-inline'` stays for scripts, because a nonce needs every page rendered per request and Next's hash mode does not cover the inline data it writes. That would cost the caching of public pages. User text is never rendered as HTML, which is the first line of defence. A new outside service (Sentry, PostHog, R2 pictures) must be added in `config/security-headers.ts`.
190. A daily clean-up (`/api/cron/cleanup`, Vercel cron, `CRON_SECRET`) removes ended sessions, unused sign-in links, old counts, holds of deleted accounts, and the hashed address of a message's sender after a day. Nothing depends on it running.
191. The dev server keeps no saved cache either (`turbopackFileSystemCacheForDev: false`). It grew past 1 GB, broke once so that no page compiled, and reading it back from a hard disk took two minutes against seven seconds without it. Turn it on again if the project moves to an SSD and starting feels slow.
192. The editor uses the whole window and every other app page keeps the centred column. Two route groups, `(editor)` and `(pages)`, each bring their own header width and layout; addresses are unchanged. On wide screens the settings panel is its own scrolling area and its content is always at least as tall as the panel, so the wheel over it never moves the page behind.
193. Node is pinned to 22 in `package.json` (Vercel would take 26, which nothing here is tested on). The root layout sets no canonical address and no share title: pages inherited them and claimed to be the home page. The logo also exists as ICO and PNG, because Google does not list SVG as a supported icon.
194. The Vercel build checks its settings before the migrations, names every missing one, and takes Vercel's own address when `NEXT_PUBLIC_APP_URL` is not set. The first deployment had changed the database and then failed on two missing settings. A secret is never made up by the build: a new one each time would sign everyone out.
195. "See how it works" opens `/how-it-works`, which plays the product instead of describing it: a CV is read, taken apart and becomes a page the visitor can use. It ends on one of five templates picked at random, never the one just shown. The template is downloaded while the CV is read, so the build takes the same 2 seconds every time and only one template is sent. With reduced motion nothing moves on by itself: the visitor presses a button.
196. The example person is Shivam, with invented jobs at Google and Microsoft. The page says so while the CV is read and above the finished page, so nobody can take it for a real career or for a link with those companies. Its message box sends nothing.
197. Cards on the landing page do not move under the pointer. One lamp lies under the whole grid: it shines through the gaps, warms the sheets and shows a pencil mark on the back. In the dark theme less light comes through, to keep text at 4.5:1.
198. The terms and the privacy policy no longer set a lowest age. It was there because data protection laws treat children's data separately. Removing the sentence does not remove those duties, so it stays on the launch list for a lawyer.
199. The tour starts with an action and has a choice in the middle. The visitor drops the CV into a machine, sees it read inside, and picks a taste: Quiet (Ink), Playful (Cameo), Dreamy (Nova), Sunny (Alcove) or Calm (Pond). "Surprise me" picks one of the five. Replaces the random page of decision 195. Ink took the place of Loupe, whose zooming lens asks for more attention than a first look gives.
200. The taste tiles live in `packages/templates/src/tastes` and use the templates' own colours and fonts, so a tile cannot promise something its template is not. The template is downloaded when its tile is pressed, not before (decision 164).
201. Paper stays white in the dark theme: `data-theme="light"` works on any element, not only on the page.

## Still open

See "Open questions" in [../planning/MVP-PLAN.md](../planning/MVP-PLAN.md): first audience, model choice, try-before-sign-up, daily allowance, domain, template styles, pricing. The slug change limit is set at 3 in 30 days (decision 109) and can be tuned in `limits.ts`.
