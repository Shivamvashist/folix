# Launch v1: the list

Everything asked for on 1 January 2027, in order. One part at a time. All of it stays on `pre-prod`: nothing is pushed to `prod`, because a push there goes live.

Each part: plan, build, check, commit. A box is ticked only when it was checked.

## 0. Ground

- [x] Commit the finished work on `prod`, locally, not pushed
- [x] Branch `pre-prod`

## 1. Twelve templates

- [ ] Live: Ink, Folio, Index, Loupe, Weft, Canvas, Deck, Alcove, Pond, Cameo, Nova, Console
- [ ] Held back in code: Reel, Unfold, Chord, Kiln, Mantle. Not in the gallery, the pickers, the tour, the landing page or any count, and refused by the server
- [ ] Works on an empty database and without the admin panel
- [ ] The `Big Shoulders` font warning is gone

## 2. Safe and fast

- [ ] Every way in is listed and read: pages, actions, routes, uploads, links, text, redirects
- [ ] A limit on each of them, counted on the server
- [ ] Inputs cannot carry code into a page, an email, a download or a log
- [ ] Ceilings on size, number and cost, for each account and for all together
- [ ] Performance: what is heavy loads late, with a loading state

## 3. Snappy

- [ ] Switching between Portfolios, Dashboard, Messages and Templates shows no loading screen the second time
- [ ] Only what may have changed is fetched again (visits, messages), with its own quiet state
- [ ] A change shows everywhere at once, without a reload

## 4. Portfolio cards

- [ ] A calmer card for phones and wide screens
- [ ] The card opens the page, a second button goes straight to editing

## 5. Premium, without a price

- [ ] Plan: what is free, what is premium, why ([PREMIUM-PLAN.md](PREMIUM-PLAN.md))
- [ ] One place that answers "may this account do this", on the server
- [ ] Tags, the upgrade window, the plan page, the plan in Settings and the sidebar
- [ ] Every time somebody meets a premium feature is stored
- [ ] Ready for a payment provider: one function gives access until a date

## 6. Own address

- [ ] `name.<our domain>` (premium)
- [ ] The person's own domain (premium), with steps, a check and clear errors
- [ ] The free address keeps working and points to the chosen one

## 7. Review

- [ ] The premium parts again, as a new user would meet them
- [ ] Every screen from 320 to 1920 px, light and dark, by keyboard, with reduced motion
- [ ] A full read for loopholes, `pnpm check`, a production build, a run on an empty database
- [ ] STATUS, DECISIONS and the launch list are up to date
