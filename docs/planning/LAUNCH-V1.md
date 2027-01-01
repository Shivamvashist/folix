# Launch v1: the list

Everything asked for on 1 January 2027, in order. One part at a time. All of it stays on `pre-prod`: nothing is pushed to `prod`, because a push there goes live.

Each part: plan, build, check, commit. A box is ticked only when it was checked.

## 0. Ground

- [x] Commit the finished work on `prod`, locally, not pushed
- [x] Branch `pre-prod`

## 1. Twelve templates

- [x] Live: Ink, Folio, Index, Loupe, Weft, Canvas, Deck, Alcove, Pond, Cameo, Nova, Console
- [x] Held back in code: Reel, Unfold, Chord, Kiln, Mantle. Not in the gallery, the pickers, the tour, the landing page or any count, and refused by the server
- [x] Works on an empty database and without the admin panel
- [x] The `Big Shoulders` font warning is gone

## 2. Safe and fast

- [x] Every way in is listed and read: pages, actions, routes, uploads, links, text, redirects
- [x] A limit on each of them, counted on the server
- [x] Inputs cannot carry code into a page, an email, a download or a log
- [x] Ceilings on size, number and cost, for each account and for all together
- [x] Performance: what is heavy loads late, with a loading state. Measured with an empty cache: the largest part of each page shows within 0.8 seconds on this computer

## 3. Snappy

- [x] Switching between Portfolios, Dashboard, Messages and Templates shows no loading screen the second time
- [x] Only what may have changed is fetched again (visits, messages), with its own quiet state
- [x] A change shows everywhere at once, without a reload

## 4. Portfolio cards

- [x] A calmer card for phones and wide screens
- [x] The card opens the page, a second button goes straight to editing

## 5. Premium, without a price

- [x] Plan: what is free, what is premium, why ([PREMIUM-PLAN.md](PREMIUM-PLAN.md))
- [x] One place that answers "may this account do this", on the server
- [x] Tags, the upgrade window, the plan page, the plan in Settings and the sidebar
- [x] Every time somebody meets a premium feature is stored
- [x] Ready for a payment provider: one function gives access until a date
- [x] One switch for all of it, off for the launch

## 6. Own address

- [x] `name.<our domain>` (premium)
- [x] The person's own domain (premium), with steps, a check and clear errors
- [x] The free address keeps working and points to the chosen one

Needs two settings in Vercel before people can use it: [addresses.md](../engineering/addresses.md). The DNS and Vercel answers were played by a stand-in while testing, so the first real domain is still to be tried.

## 7. Review

- [x] The premium parts again, as a new user would meet them
- [x] Every screen from 320 to 1920 px, light and dark, by keyboard, with reduced motion
- [x] A full read for loopholes, `pnpm check`, a production build, a run on an empty database
- [x] STATUS, DECISIONS and the launch list are up to date

What the review found and what was done about it: decisions 283 to 287, and "Final review" in [STATUS.md](STATUS.md).
