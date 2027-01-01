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
202. The tour's CV can be dragged into the machine as well as dropped with the button. The header's "How it works" goes to `/how-it-works`, not to the section on the landing page. The line that says the jobs are invented stands where the CV is read, which is where they are seen (keeps decision 196).
203. Making a portfolio uses the pieces of the tour: the machine takes the CV, the scanner reads it inside, the look is picked by taste or from all templates, and the page is built on screen. They moved out of `components/tour` into `machine/`, `tastes/` and `shared/`, and [MOTION-LIBRARY.md](../design/MOTION-LIBRARY.md) says which piece is for what. New pages use these before anything new is made.
204. Building takes at least 2.1 seconds, so the page is seen coming together and does not flash past. With reduced motion it takes as long as the server does.
205. In the gallery Ink leads Quiet pages and Nova leads After dark. A group can name its lead (`lead` in `collections.ts`). The lead is the wide tile, which only appears in a group with an odd number of templates.
206. Loupe was made again and calmer: a name in solid ink, one real lens over it and print that is too small to read without it. The sheet of film with frames, a lamp and a stage beside it asked for too much at once.
207. Console is one terminal window that behaves like one: lamps that answer, a status line, a prompt that takes commands. Weft's cloth of a chosen project is a narrow strip on a phone, so the words come first. Nova ends with a sunrise instead of a plain ball.
208. Unfold, the fourteenth template: a pop-up book in 3D whose pages turn with the scroll. Every piece of paper is placed by the geometry of a real V-fold, not by a timeline, so it can stop anywhere and always folds flat. A test checks that no piece sticks out of the closed book.
209. three.js is accepted, for Unfold only. It was left out before because CSS and small shaders did the job. Pages, shadows and a camera in one scene are what it is for. It loads after the text, only with this template, draws only while something moves, and one renderer serves all books on a page. The plain `WebGLRenderer`, not the WebGPU one, which is larger and slower for this. Without WebGL the same scenes appear as flat pictures.
210. Chord, the fifteenth: a concert poster that is an instrument. Every tool is a string, thick and low when it was used often, a project is the chord of its tools and a role is struck once for each of its years. It is silent until a visitor asks for sound, stops when the tab is hidden, and the sound is worked out in the browser (Karplus and Strong), so there is no file to download.
211. Kiln, the sixteenth: a potter's studio around one pot. It is thrown on a wheel, the visitor can shape it, and it meets them again glazed, fired and finished at the end. Every project is a pot with one ring for each result. The shape lives in the browser only and is never stored.
212. Mantle, the seventeenth: an audience in a castle at night with a masked figure. Asked for in the mood of an armoured villain from comics. Folix is a public product, so the figure, its mask, its world and every name are our own, and nothing in the code, the copy or the art refers to an existing character. Keep it that way when it is changed.
213. three.js is now used by three templates (extends decision 209). What they share is in `packages/templates/src/three`: one renderer for the whole page, the stage that loads and draws a scene, springs, and the glow for dark rooms. A scene draws half as often while only slow things move, and smaller when a machine is too slow for full size. Each template still loads only its own scenes, after its text.
214. Every collection in the gallery starts with one wide tile, its lead. The others stand three in a row where that comes out even, and two otherwise. Before, a collection of four lost its lead.
215. Cameo has ten characters instead of twelve. The founder's two and the turban and beanie were made again, and six are new: Butterflies, Grillz, Bubblegum, Headphones, Wink and Monocle. Each has one opinion on its face, because a neutral face looks like nobody. A new portfolio starts with Headphones. This replaces the number in decision 170 and the default in 171.
216. A character that is taken out is kept as a name in `RETIRED_AVATARS`, pointing at the one that takes its place. Saved and published pages that chose it keep working, and nothing in the database has to change.
217. The mask in Mantle is a face, not a helmet: two plates for a brow, wide slots for the eyes, a wedge for a nose, a grim open mouth, a square chin and hollow cheeks. It was redrawn from a picture the founder sent, because the first version with vents and thin eyes looked like a machine. The outlines are lists of points in `mantle/visage.ts`. Seams, rivets and scars are one picture drawn in code (`etching.ts`). The fire in the eyes is mapped to the opening itself (`gaze.ts`), so it cannot sit off its middle. This brings the figure closer to an existing comic character than decision 212 wanted. The names, the hall, the clasps and the gold hem stay our own, and it is on the launch list for a lawyer.
218. Holding the mask takes it apart: the plates let go one by one, sparks leave every edge, and it slams shut when it is let go. A short press is still the surge of light, so nothing that worked before is lost.
219. Armour in Mantle locks like a latch: a piece hangs, trembles, snaps and recoils. The dots at the side of the page are links to the sections, at least 44px high to the finger.
220. A pot in Kiln turns with the scroll, because a thing that turns by itself is one people try to turn. Over a pot the mouse pointer becomes a small hand that opens, grips and shapes. Its eight pictures are 32 KB, made with `tooling/avatars/hand.py`. Until they are loaded, and in the editor, the usual pointer stays. A finger needs no hand, so on a phone it only shows the move. On the wheel it shows by itself, at most three times, how the clay gives, until someone touches it.
221. `/images` holds pictures that belong to a template and not to a person. They are cached like the avatars (decision 172).
222. The hood and the cloak in Mantle each have two shapes, and move between them on a spring (`createFalling` in `mantle/cloth.ts`). The hood is thrown back while the plates come in, falls over the brow once they are shut, and goes back again while the mask is held open, so nothing passes through the cloth. The cloak settles over the shoulders with the last piece of armour. Mask and armour share one worn steel, with the same scars and rivets.
223. The app has a frame of its own: a sidebar, a slim top bar and pages up to 96rem wide. People have to notice that they went from the public site into their workspace, and there was no room for more pages in a pill. This replaces decisions 69 and 93, and the header in 192.
224. The sidebar has the pages on top, and the theme and the account at the foot. The account is also a round button in the top bar, because people look for it there. Settings is in that menu and not among the pages.
225. The sidebar folds with CSS only (the `rail` variant): by hand, in the editor, and below 1280px. So layouts that start at `lg` have the room they were made for, and nothing moves after the page is painted. On a phone it is a tab bar instead of a menu, because four pages fit and one press is less than two.
226. The editor has no top bar from the tablet up. The folded sidebar takes 72px of width, and the page being edited wins 72px of height.
227. Messages have a page of their own. The dashboard shows the latest five. Search, order and filters run in the database, so they cover every message and not only the ones that are loaded. A message that is opened is marked read. One that is archived can be brought back from the notice.
228. The dashboard loads 180 days at once and works out ranges and pages in the browser. It is a few hundred small numbers, and a filter that answers at once is worth more than the bytes.
229. A portfolio card shows the draft itself in a small frame, not a picture made earlier. It is never out of date, and it brings only its own template.
230. The landing page stays the same file for everyone. Whether somebody is signed in here is remembered in the browser, and one attribute on `<html>` shows "Continue to dashboard" instead of "Sign in" before the page paints. It proves nothing: every page of the app still asks the server. Signing out, deleting the account and opening the sign-in page signed out all take it away.
231. The hero has the Folix machine instead of loose cards. Dropping the CV there is the first step of the tour, so the tour goes on at the reading and does not ask for it twice. This replaces the cards, not the tour: "See how it works" still starts at the beginning.
232. A CV can be read by Google Gemini, and that is the only thing a model does. The key is `GEMINI_API_KEY`. The model is `gemini-3.8-flash`: it sees the page itself, so columns and scans are no trouble, and one CV costs a few cents at most. A Claude model is still the plan for writing. This starts the AI part of milestone 6 before milestone 3.
233. Only a key from a project with billing on may be used. On the free tier Google may use what is sent and people may read it, and Google asks not to send personal details there. The privacy policy and the note at the upload name Gemini as soon as the key is set, and not before.
234. Without a key, after 15 CVs in a day, or when Gemini fails, the built-in rules read the CV. They now read a page in columns, keep apart what stands apart on a line, join wrapped dates, and find the name by its size. An upload never depends on a service being up.
235. What the model returns is checked against the text of the file, and what is not in it is dropped: a company, a number, a link. A scan has no text to check against, so there the review screen is the only check. Phone numbers never go on.
236. Longer CVs fit: points up to 400 characters, 12 per job or project, 12 projects, 12 jobs, 8 links, 8 groups of skills. Text that is still too long ends after a sentence or a word, never inside one.
237. Every call to a model is written to `ai_usage`: tokens, time and outcome, never content.
238. The editor says at all times whether visitors see the latest: a note under the tabs, a dot on Publish, and a key in the bar while the panel is hidden. The note always takes the same room, so the first edit moves nothing.
239. A page can publish its updates by itself, off by default and only after its owner has published it once. It goes live 15 seconds after the last edit, a minute while the cursor is still in a text, and at once when the editor is left. Every edit is saved, but only a pause publishes. A daily run catches what a closing browser missed.
240. Bringing a live page up to date is a route handler and not an action. A browser can send it while the page closes, and actions run one at a time, which would hold up saving. It never makes a page public: whether the page is live, and whether the setting is on, is checked again in the same transaction.
241. Shades and Bucket hat are back to how they were first drawn, and Butterflies is taken out: the founder found the new three odd. So Cameo has nine characters (replaces the number in decision 215). The two keep their own pictures and their own way of drawing an eye, and the tools no longer make them again.
242. The address of an avatar carries a version (`?v=2`). The numbers for the eyes ship with the code and the picture is kept for a day, so without it a returning visitor could see an old head with new eyes. This replaces the last part of decision 172.
243. A list to choose from is our own `Select` on Base UI, not the device's. The device draws its open list in its own style, which cannot be changed.
244. The gallery shows a picture of each template, and the real page only when a mouse rests on it or something is tried on. Seventeen live pages, several with 3D scenes, froze the page for up to 7.7 seconds on a slow computer and left it blank while scrolling. The pictures are made by `tooling/posters` and carry a version in their address.
245. Previews of the owner's own content cannot be pictures, so they take turns (`preview-queue.ts`): the nearest first, one at a time, never while scrolling, and they are taken down again when they are far away. A blurred picture of the template stands in their place.
246. The template registry holds names and moods, not components. `live-template.tsx` is the one place that loads a template's code, so listing them does not download them. This takes decision 164 to the signed-in pages.
247. A portfolio opens as visitors see it, and editing is a press away. View and edit are the same screen and the same page, not two addresses: Next keeps left screens alive, and two of them would hold two copies of one draft.
248. A new portfolio is asked for its address and published on a screen of its own (`/app/portfolios/<id>/launch`), before it is seen in the app. It can be skipped, and nothing is public until the key is pressed. The first address offered is one that is free.
249. On narrow screens the settings are a drawer with three stops, moved by `translate` alone. It is our own and not a library's: the same element is the panel on wide screens, so nothing is built twice and a half typed address survives turning a tablet.
250. A 3D scene is made in steps: `Act.prepare` and `compile` have the graphics card build every surface before the first picture, and `pause` gives the page a turn between two heavy steps and waits for a scroll to rest. The large pieces of Mantle are kept once made. The first view of Mantle stopped the page for 4 seconds, and now for 0.3 at most.
251. The admin panel is a repository of its own and talks to Folix through a signed API (`/api/admin/v1`). Each request is signed with Ed25519: Folix holds public keys only, so nothing that leaks here can sign. A shared secret or an admin session would have been simpler and would leak from both ends.
252. One route file and one door for the whole admin API. Checks are not repeated per endpoint, so none can be missing. Without keys the API answers 404.
253. Each signed request works once, for a minute, for one site. Every refusal reads the same, and the reason is only in our log.
254. Answers of the admin API pass through a schema that drops what it does not name. No sessions, network addresses, tokens, messages or drafts leave.
255. A ban is one fact on the account, asked for wherever it matters, and nothing is copied to pages. Lifting it brings everything back. It is checked where sessions are made, before and after, and with each request. Admins cannot be banned, and the database agrees.
256. A banned person is told so after they have proved the account is theirs, never for typing in an email address.
257. `admin_audit` is written in the transaction of the change and can only grow: the database refuses to change or delete a row. It names accounts by id only.
258. Templates are switched off in the database, not in code. A page keeps its choice and wears Ink while it is off. Ink is the default template and can never be off (enforced in code and by the database).
259. Sign-ups, new pages, first publishes and deletions are counted by triggers in Postgres, so no code path can forget one and a deleted account does not change the past.
260. Visits to Folix are counted once a day per browser session, by area and by one of five kinds of source. The browser works out the kind and never sends the address. No analytics service.
261. Days on which an account was used are kept for 13 months, are in the download, and go with the account.
262. AI cost is worked out when it is asked for, from stored tokens and a price list with dates. A call without a price is reported, never counted as free.
263. Version one goes live with twelve templates. The other five are held back in code (`HELD_TEMPLATE_IDS`), so neither an empty database nor the admin panel can bring them out.
264. Every signed-in action has a limit for each account, and what costs money (the CV model, sign-in emails) has one for everybody together.
265. Only the sign-in addresses we use are open. The library's other thirty or so answer 404.
266. A PDF is read on a thread of its own and stopped after 12 seconds. A file of 2 KB can otherwise hold a server for hours, and no timer on the same thread gets a turn to end it.
267. Files are judged by their bytes, not by what they say about themselves. A locked PDF and one with LZW packing cannot be judged, so they are refused.
268. Text loses marks that turn its direction, unseen characters and piled-up accents before it is stored. Markup stays, because it is only ever shown as text.
269. The tabs of the app read from one cache in the browser, filled by the first page load. Their pages are static, so a tab opens at once, also the first time. It replaces reading page data on the server for these four.
270. That data is split by how it changes: portfolios are asked for again after a change, visits and messages by themselves (on return, and every two minutes while the tab is looked at).
271. On a portfolio card the card looks and Edit edits. Edit is a hash on the same address, so Next keeps one copy of the screen.
272. Premium is a pass for one or three months, paid once, with everything in it. It does not renew, so nobody is charged by surprise. Nothing is sold per template. No price yet: the button notes who wants one, and says so.
273. A premium template can be worn and edited for free. Only publishing it needs a pass, and the server checks that in the one function everything goes live through.
274. When a pass ends, pages stay online as they were published and no words are lost. What a pass switched on is off again.
275. Whether an account has premium is worked out from the dates of its passes, so nothing has to run when one ends. A payment is a reference that counts once.
276. Each time somebody meets a premium feature is stored with the feature, the place and how far they went. It is in their download and goes with the account.
277. Foil is on premium things and on nothing else.
278. A request is sorted by the name it came to, in `proxy.ts`, without the database. At anybody's own address there is one page and nothing else of Folix: no sign-in, no app, no API but counting a visit.
279. A domain goes live only with a proof in its own DNS, made for one account. Pointing here is not enough: the last owner may have left it pointing. The newest proof wins.
280. The host is asked to add a domain after the proof, never before, so its limit cannot be used up by names that are not theirs.
281. The free address never redirects to the own one. It names it as the main address for search engines instead, so a domain that lapses or is sold cannot lead our visitors elsewhere.
282. Own addresses work 14 days past the end of a pass, and then lead to the free address with a temporary redirect.
283. Somebody without a portfolio sees the two ways to begin in place of empty tiles, without a screen in between.
284. A domain is taken off at the host only if we had it added there (`held_at`, written before we ask). Going by what somebody typed, anyone could have a name of ours taken off.
285. A live domain is looked at once a day too. After three bad days it stops being the main address, links included, and the first good look brings it back.
286. When the host cannot answer, we say that we could not look. An error is never shown as "your settings are wrong".
287. Publishing without a pass stores the fallback, not the choice, when the chosen template is premium or held back and off. Else it would be live for free on the day that template comes back.
288. Premium has one switch, `NEXT_PUBLIC_PREMIUM`, and it is off unless it says `on`. Folix goes live without a word about passes, and a forgotten setting can never sell something.
289. While it is off, premium templates are "coming soon" and the rest is not mentioned. Giving them away first and locking them later would feel like a loss.
290. The switch takes nothing away: a page that is live in a premium template stays and can be updated, and a running pass goes on. One file reads the setting besides `env.ts`, so that Zod stays out of the browser (decision 185).
291. No text counts the templates. How many can be had depends on the switch.

Numbers 272 to 291 belong to work that is not released yet.

292. The waitlist is a page of its own at `/waitlist`, with no way to an account on it. Its tour has an address of its own too, `/waitlist/how-it-works`, so a reload or a shared link still ends at the waitlist. Search engines are sent to `/how-it-works`.
293. A price that was not given is stored as null, never as zero or a default. The slider starts beside its scale, with a gap before ₹0, and a scroll over it on a phone leaves no answer. It asks for rupees a month, and its end stands for ₹1,000 or more.
294. The waitlist form posts to an address (`/api/waitlist`) and not to a server action: the page is shared widely and stays open in tabs, where an action of an older deployment may not exist any more.
295. An address is on the waitlist once. Joining again fills in what was left out and changes nothing that was said, and the answer never tells that somebody was on it already.
296. Different visitors are counted without knowing who they are: the browser remembers the last day it was counted on and says only whether it is new that day, that month or ever ([../engineering/numbers.md](../engineering/numbers.md)).
297. No promo video on the waitlist page. The machine is the demonstration, and it can be tried.
298. Until Folix opens, "Build my portfolio" on the landing page (in the hero and at the end) and at the end of the tour leads to the waitlist. Signing up stays possible through "Start free" and "Sign in". To undo it: `ROUTES.login` in `hero.tsx`, `final-cta.tsx` and `tour-exits.ts`.
299. What is on the waitlist has to be safe to write to and to export: an address is only an address, a name is one line without links, and the exported feedback cannot run in a spreadsheet. Addresses are not proved to belong to anybody until there is a sender for emails. One network can add 10 entries an hour.
300. The counter on the waitlist page shows the real number of people and nothing else. It is served as a file made anew at most once a minute, so looking at it never reaches the database. When it cannot be counted the wheels stay blank.
301. The CV over the machine can be taken by finger on pages that scroll too: after resting on it a moment, or by pulling it sideways. A quick swipe stays with the page, so nobody feeds the machine by scrolling. Decision 67 still holds for decorations.

## Still open

See "Open questions" in [../planning/MVP-PLAN.md](../planning/MVP-PLAN.md): first audience, model choice, try-before-sign-up, daily allowance, domain, template styles, pricing. The slug change limit is set at 3 in 30 days (decision 109) and can be tuned in `limits.ts`.
