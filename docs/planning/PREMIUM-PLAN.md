# Folix Premium: the plan

Written on 1 January 2027. Everything here is built without a price, except where it says "later". What is left to do when the price is known is in section 8.

## 1. The idea in four lines

- **One pass, everything in it.** One month or three months, paid once. It does not renew by itself, so nobody is charged by surprise.
- **Free is a real product.** A free page can be made, edited, published and found, for ever. It carries a small "Made with Folix".
- **Try first, pay to show.** A premium template can be put on and edited with your own words. Only publishing it needs a pass.
- **Nothing is taken hostage.** When a pass ends, pages stay online and no words are lost.

## 2. What is free and what is premium

| What                                | Free                     | Premium                                              |
| ----------------------------------- | ------------------------ | ---------------------------------------------------- |
| Templates                           | 7, all with every colour | All 12, and every new one                            |
| Address                             | `folix/shivam`           | Also `shivam.<our domain>`, or a domain of your own  |
| Portfolios                          | 2                        | 10                                                   |
| "Made with Folix" under the page    | Shown                    | Can be switched off. "Report this page" always stays |
| Visits over time                    | 7 and 30 days            | Also 90 days                                         |
| CV reading, editor, fonts, messages | All of it                | The same                                             |
| Writing help, CV check              | Later                    | Later (section 7)                                    |

**Premium templates:** Nova, Pond, Alcove, Cameo and Weft. They move the most, took the most work, and are the ones people show around. The seven free ones cover every kind of job: Ink, Folio, Index, Loupe, Canvas, Deck and Console.

Why these five things: an own domain is the most common paid feature among portfolio builders, followed by no badge, statistics, templates and more sites. Nothing people need to get a first page online is locked.

## 3. What happens when

| Moment                          | What the person meets                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Picks a premium template        | It goes on. A quiet line says it is a premium one: free to try, a pass to publish                       |
| Publishes with one              | The premium window, with their own page in mind. Going back to the last free template is one press away |
| Switches off "Made with Folix"  | The window                                                                                              |
| Wants an own address            | The window                                                                                              |
| Opens "90 days"                 | The window                                                                                              |
| Has 2 portfolios, wants a third | The window                                                                                              |
| Wants to see what premium is    | The Premium page, from the sidebar, the account menu, Settings, and every window                        |
| A pass begins                   | The page says so and lists what can be switched on now                                                  |
| 7 days before it ends           | One line in the sidebar and in Settings. No email yet (later)                                           |
| It ends                         | See below                                                                                               |

**When a pass ends**

- A page that is live in a premium template **stays live and looks the same**. Publishing a change to it needs a pass, or a free template.
- "Made with Folix" comes back.
- An own domain or subdomain keeps working for **14 more days**, and then leads to the free address (a cached page can take ten minutes longer). The settings are kept, so a new pass switches it on again.
- All portfolios stay, also more than two. A new one can be made when there are fewer than two.
- Visits go on being counted. The 90 days are there again with the next pass.

A second pass bought early is added to the end of the first. No day is lost.

## 4. The rules for building it

- **One place answers.** `getAccess(userId)` on the server says whether a pass is running and until when. What premium includes is one table in `packages/schema/src/premium.ts`. Nothing else asks "is this person premium" in its own way.
- **The server decides.** The browser shows tags and windows. Publishing, creating, switching the badge off, addresses and figures are checked again on the server.
- **A pass is a row, never a flag.** It has a start, an end and a source (gift or payment). Access is worked out from the time, so nothing has to run at midnight.
- **Cached public pages end on time.** A page that depends on a pass is never cached past the end of it.
- **An admin takes a pass back by ending it.** The row stays.

### Stored

| Table            | What is in it                                                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `premium_passes` | account, which pass, source, start, end, ended early at, a reference that is unique (the payment's id, so one payment counts once)             |
| `premium_events` | account, feature, where it was met, what happened, a detail such as the template, time. Kept 13 months, in the download, goes with the account |

This is simpler than section 6 of [ADMIN-PLAN.md](ADMIN-PLAN.md), which was written for subscriptions. With single payments there is nothing to renew, cancel or collect again. `payments` and `payment_events` from that section are still needed, and come with the provider.

### What is written down about interest

Three steps: `seen` (a window opened), `opened` (went on to the Premium page) and `wanted` (pressed "get"). Each with the feature and the place. So we can read: which feature makes people curious, which one makes them act, and where. The people who pressed "get" are the first to write to on the day it goes on sale.

## 5. How it looks

- **The pass is a thing.** A ticket on dark paper with a strip of foil. The foil catches the light as the pointer or the phone's scroll moves over it. It is the only place in Folix where foil appears, so it always means premium.
- **The tag** is a small dark label with a sliver of that foil. One size, one word. It sits beside a thing, never on top of somebody's page.
- **The window** shows what was asked for, moving: the address being typed, the badge peeling off, templates fanning out. One headline, one line, one button. "Not now" is as easy to find as "See Premium".
- **Never twice in a row.** It opens only because somebody pressed something premium, never by itself. No countdowns, no crossed out prices, no guilt.
- The Premium page: the pass, the two lengths, what is in it next to what is free, and short answers.

## 6. Price, a suggestion

Nothing is decided. Two passes, paid once:

| Pass         | India | Elsewhere | A month |
| ------------ | ----- | --------- | ------- |
| One month    | ₹299  | $7        | ₹299    |
| Three months | ₹599  | $15       | ₹200    |

Why:

- The closest product with passes that do not renew, Kickresume, asks $9 for one month and $18 for three (read on its site on 1 January 2027). Folix is new, so a little below.
- Most portfolio builders ask $7 to $16 a month, and renew by themselves. "Paid once, ends by itself" is a reason to trust a small new company.
- Three months is the length of a job search, so that is the one to recommend.
- Under ₹600 a student decides alone.

Worth thinking about:

- **An own domain wants more than three months.** Nobody prints a domain on a CV that stops in spring. A pass for a year (₹1,499 or $49) belongs beside the two, at the latest when domains are used.
- **One price for everybody by country,** not by guessing who can pay more.
- **Refund:** 7 days, no questions, if no own domain was connected. Easier to keep than to argue about.

## 7. Later: writing help worth paying for

Planned, not built. Each one works with facts the person gave. None may add one (working rule 4).

| Idea                      | What it does                                                                                                                   | Free or premium                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- |
| **Stronger lines**        | Three ways to say one line, shorter and with a verb first. Where a number is missing it asks for it, and never makes one up    | 5 a month free, then premium    |
| **Can a machine read it** | Reads the page the way hiring software does: clear titles, dates, plain skill names. A list of what to fix, each with a button | The list free, fixing premium   |
| **Against this job**      | Paste a job advert. It shows which of its words are on the page, which are true but missing, and which are not there at all    | Premium                         |
| **What matters first**    | Says which project to lead with for a role, and why. One press reorders                                                        | Premium                         |
| **A page for this job**   | A copy of a portfolio with the order, headline and bio turned to one advert. Uses the 10 portfolios                            | Premium                         |
| **The CV from the page**  | A clean PDF that hiring software reads, from the same facts                                                                    | Plain one free, designs premium |
| **Ten seconds**           | What somebody in a hurry takes away from the page, next to what you wanted them to                                             | Premium                         |
| **First words**           | A short message to go with the link, for a recruiter or a founder                                                              | Premium                         |
| Password for a page       | For work under an agreement. No AI, often paid for elsewhere                                                                   | Premium                         |

Start with **Stronger lines** and **Can a machine read it**. They need nothing new around them, help in the first ten minutes, and say by themselves why premium exists. Then "Against this job", which brings people back for every application.

Before building: a limit for each account and each day on what costs money, as CV reading has already, and a check of every answer against the person's facts, as `drop-unfounded.ts` does for CVs.

## 8. What is left when the price is known

1. Put the two prices in `apps/web/src/config/premium.ts`. They show everywhere at once.
2. Choose the provider (ADMIN-PLAN section 6). Its page takes the payment. Our route checks its signed message, stores it, and calls `givePass()`. That is the whole connection.
3. Point `wantPass` at the provider's page in place of "we will write to you".
4. Terms: price, refund, what happens at the end. A tax adviser on GST. Vercel's paid plan, because the free one is not for selling.
5. Write to everybody with a `wanted` event.
6. One real payment and one real refund by ourselves.
7. Set `NEXT_PUBLIC_PREMIUM=on` in Vercel and redeploy. Until then there is no sign of premium ([environment.md](../engineering/environment.md)).

Until then a pass can be given by hand: `pnpm premium:give <email> <month|quarter>`.
