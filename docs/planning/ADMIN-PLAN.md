# The admin panel: plan

One master panel, in a repository of its own, where every project of ours has its place. Folix is the first. This file says what the panel is, what Folix has ready for it, and what comes later. How to talk to Folix: [admin-api.md](../engineering/admin-api.md).

## 1. Where things are

| Part                                                            | State                                                                                      |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Signed API in Folix, with keys, limits and a log                | **Built**                                                                                  |
| Figures over time, for any window                               | **Built**                                                                                  |
| AI use and cost, in all and per request                         | **Built**                                                                                  |
| Accounts: list, search, look at one, ban and unban              | **Built**                                                                                  |
| Taking down and putting back a page, inside its owner's account | **Built**                                                                                  |
| Templates on and off, with Ink as the fallback                  | **Built**                                                                                  |
| What people see: banned, page taken down, template taken down   | **Built**                                                                                  |
| The panel itself                                                | Built, in the repository Master-Control, for looking and for changing things. Not live yet |
| Notifications                                                   | Planned (section 5)                                                                        |
| Plans, prices, payments, monthly run rate, what sells           | Planned (section 6)                                                                        |

`/app/moderation` in Folix stays for now. It writes to the same log. Once the panel has reports and takedowns, decide whether to remove it: one way in is easier to guard than two.

## 2. How it fits together

```
You, in a browser  ->  the panel's server  ->  Folix  /api/admin/v1
   passkey              holds private keys       holds public keys
                        its own database         its own database
```

- The browser never talks to a project. It never sees a key.
- The panel never opens a project's database. It gets what the API gives it.
- Each project has its own key pair. Losing one does not open the others.
- If the panel is down, the projects do not notice. If a project is down, the panel says so and shows the rest.

### Every project speaks the same way

- `GET /api/admin/v1` answers with `project`, `version`, `features`, `scope` and `time`. The panel draws a tab only for a feature it finds there.
- The same signing, the same shape of windows (`from`, `to`, `interval`), lists (`nextCursor`), errors (`error.code`, `error.message`, `requestId`) and changes (`note` in, `changed` out).
- Common features get the same names: `overview`, `users`, `audit`, later `money` and `notifications`. What only one project has (Folix: `templates`, `ai`) is a tab of its own.
- A new project copies the three schema files and `admin-door.ts` from Folix. When a third project does, make a small shared package of it.

## 3. The panel's own safety

The panel holds the keys to everything, so it must be harder to enter than any project.

- **One owner.** The account is made by a command, not by a sign-up page. There is none.
- **Passkey**, with a second one kept somewhere else for the day the first is lost. No password, no email link, no "forgot" page. Getting back in without a passkey needs access to the server.
- **Short sessions:** 12 hours, one device listed per session, end all with one button.
- **Asked again before a change.** Banning, taking down, prices and switching a template need the passkey again, for five minutes at most.
- **Two keys per project:** `read` for charts, `full` used only by the code that makes changes.
- **Private keys** in the host's encrypted settings, marked sensitive, production only. Never in its database, a log or an error.
- **A strict content policy**, no scripts from elsewhere, no analytics, not in search engines, on its own domain that is not linked from anywhere.
- **Vercel Firewall** in front: allow known networks only if yours is stable, and otherwise a rate limit on every path. In front of Folix, one rule that limits `/api/admin/`.
- **Its own log** of sign-ins and changes, with the `requestId` Folix gave back, so the two can be laid side by side.
- **An email to you** for every new sign-in and every change.
- **Preview deployments** never get live keys.
- A yearly change of keys, and one practised run of the kill switch.

## 4. Building the panel

Same stack as Folix, so nothing new has to be learnt: Next.js, TypeScript strict, Tailwind, Drizzle on its own Neon database, Better Auth with its passkey plugin, Zod.

| Step | What                                                                                                  | Done when                                                                                   |
| ---- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| A1   | The repository, the owner's account, passkeys, sessions, the log                                      | A stranger finds a sign-in page and nothing else. A second person cannot get an account     |
| A2   | The signed client, the list of projects, the manifest, the state of each                              | Folix shows as connected. A wrong key, a wrong clock and a project that is down each say so |
| A3   | Folix overview: figures with change, one chart per figure, 7, 28 and 90 days, 12 months and own dates | The figures match the database. The window is in the address, so a view can be kept         |
| A4   | AI: cost over time, per request, per person, prices                                                   | The month agrees with Google's invoice within a few percent                                 |
| A5   | People: list, search, one account with its pages, ban, take down, put back                            | Each change asks for a reason and a note, asks for the passkey, and shows up in both logs   |
| A6   | Templates: on and off, with how many pages it touches, said before the switch                         | Switching one off and on again on the live site, with a test page                           |
| A7   | Reports, and an email when one arrives                                                                | `/app/moderation` in Folix can go                                                           |
| A8   | Notifications (section 5)                                                                             |                                                                                             |
| A9   | Money (section 6)                                                                                     |                                                                                             |

Numbers are kept for a minute in the panel's server, so that moving between tabs does not ask Folix each time.

### Questions the figures should answer

Do people come (visits, sources)? Do they sign up (sign-ups against visits)? Do they finish (first published against pages made)? Do they come back (active people)? Is the result used (visits to pages, messages)? What does it cost (AI per request, per person, per month)? Later: does it pay?

## 5. Later: notifications

Not built. To tell people something from the panel: news, a warning, that a template is gone.

- **In the app first.** A bell in the sidebar and top bar, a list, unread and read. No permission to ask for, works for everybody.
- **Email second**, through Resend. Needs the domain. Messages about the account always go out. News only to those who said yes, with a link to stop in each one.
- **Browser push last**, if at all. It needs a permission most people refuse, and on an iPhone only works for an installed app.

What Folix will need: `notifications` (id, title, text, link inside Folix, audience, starts, ends, made by) and `notification_reads` (user, notification, time). One row per message and not one per person, so telling ten thousand people is one insert. Audiences are a fixed list: everybody, people with a public page, people in one template, one account. Text is shown as text. Endpoints: `GET`, `POST` and `DELETE /notifications`, and a count of who would get it, shown before sending. A message can be taken back. A `full` key is needed, and the log gets `notificationSent`.

Folix can then send some by itself: page taken down, page back, template taken down, a visitor wrote.

## 6. Later: plans, prices and money

Not built. Nothing in Folix costs anything today, and the terms say so.

### What could be sold

The proposal from the product plan. Decide before building:

| What                          | Free    | Paid   |
| ----------------------------- | ------- | ------ |
| Portfolios                    | 1 or 2  | more   |
| "Made with Folix" at the foot | yes     | no     |
| Templates                     | most    | all    |
| Own domain                    | no      | yes    |
| Figures about visits          | 30 days | longer |
| AI writing and CV reading     | a few   | more   |

### How it is stored

- `plans`: id, name, on or off, order. `plan_features`: plan, feature, limit. The app asks "may this account do X, and how often", in one function on the server, and never "which plan is it". So what a plan holds can be changed from the panel without a release.
- `prices`: plan, currency, amount in the smallest unit, monthly or yearly, valid from, the provider's id. **A price is never edited.** A new one is a new row, and whoever pays the old one keeps it until told otherwise.
- `subscriptions`: account, price, state (trying, active, late, cancelled, ended), start, end of the paid time, cancelled at.
- `payments`: account, subscription, amount, tax, fee, currency, state, the provider's id, time. Only added to. A refund is a row of its own.
- `payment_events`: every message from the provider, with its id unique, so one that arrives twice counts once.

### Rules

- **No card details, ever.** The provider's own page takes them.
- **The provider's signed message decides** that something was paid, never the browser coming back to a "thank you" page. Read the raw body, check the signature, store it, then act.
- A daily run compares our subscriptions with the provider's and reports what differs.
- Money is whole numbers in the smallest unit. Sums are kept per currency, and turned into one only for showing, at a rate that is stored with the day.
- A ban ends the subscription at the provider too. Whether to pay back is decided by hand.
- Deleting an account cancels the subscription first. Invoices stay as long as the law asks, without the rest.

### What the panel shows

`GET /money` with the same windows as `/overview`:

- **Monthly run rate (MRR):** what all running subscriptions bring in a month. A yearly one counts for a twelfth. Without tax, refunds and single payments. Split into new, more, less, gone and back.
- Money that came in, refunds, fees and tax. Paying people, new and gone. Income per paying person.
- **What sells:** by plan, by price, by country, and by the feature somebody was looking at when they paid.
- Cost beside income: AI from `/ai`, and the hosting entered by hand each month.

Changes, each with a note and the passkey: a new price, a plan on or off, what a plan holds, a free month for one account, a refund.

### Which provider

To check when the time comes, not now:

- **Stripe** is by invitation only for new accounts in India (read on its support page on 30 Dec 2026).
- **A merchant of record** (Paddle, Lemon Squeezy or Dodo Payments, for example) sells in its own name and takes care of tax in other countries, for a higher fee. Attractive for one person selling worldwide. Check that they pay out to India and accept this kind of product.
- **Razorpay or Cashfree** if most customers are in India: UPI and repeated payments. Tax abroad is then ours.

Before the first payment: Vercel's paid plan (the free one is not for commercial use), prices and refunds in the terms, a tax adviser on GST, and a page where people can see, change and end their plan by themselves.

### Order

1. Decide what is sold and for how much. 2. Limits on the server through one function, everybody on "free", nothing changes for anybody. 3. The provider in its test mode, with its messages. 4. The plan page and settings. 5. `GET /money` and the tab in the panel. 6. Live, with one real payment and one real refund by ourselves.

## 7. AI cost: what we know today

Every request to Gemini is stored with its tokens, so the cost of each one, each person and each month is known. The one real CV read so far cost about 0.6 US cents, which would be about 1.1 from January on.

| `gemini-3.8-flash`, per million tokens | In    | Out   |
| -------------------------------------- | ----- | ----- |
| Until 31 Dec 2026                      | $0.75 | $3.75 |
| From 1 Jan 2027                        | $1.50 | $7.50 |

**Google's price doubles on 1 January 2027.** Both are stored, so the figures follow by themselves. When Google changes a price again, or another model is used, set the new one with `PUT /ai/prices`. A call without a price is reported and not counted as free. [Google's price list](https://ai.google.dev/gemini-api/docs/pricing), read on 30 Dec 2026.

Still missing: a hard limit on what a day may cost. Each account can have 15 CVs a day read by Gemini, but there is no limit for all of them together. Set a budget alert in Google Cloud, and consider a limit of our own before Folix is advertised.

## 8. Known limits

- A banned person can make a new account with another email address. Stopping that means storing more about everybody (devices, networks), which we do not do. New accounts can be banned again.
- Copies of a page in search engines and link previews live on for a while after a takedown.
- An image shown when a page is shared (`opengraph-image`) follows the page, but apps keep their own copies.
- Texts on the landing page and the tour say "seventeen templates". If one stays off for long, change the number.
- Figures by day are UTC. A day in India begins at 5:30 of it.

## 9. To switch it on

1. Two pairs, made in the panel's repository once its server exists: `pnpm keys:new folix read`, and `pnpm keys:new folix full` when changes should be possible.
2. The public lines into `ADMIN_API_KEYS` in Vercel (Production), with a comma between them, the private halves into the panel.
3. Redeploy both. `GET /api/admin/v1` answers with the manifest.

Until then leave `ADMIN_API_KEYS` out. The rest (bans, templates, figures being collected) works without it, and the figures start on the day this version goes live.
