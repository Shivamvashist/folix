# Addresses of a page

Every published page is at `<app>/<slug>`. With a pass it can also be at a subdomain of ours (`shivam.folix.in`) and at a domain its owner bought. The free address always stays.

## Switching it on

Both parts are off until their settings exist, and the app says so to people with a pass.

**First of all:** `NEXT_PUBLIC_APP_URL` has to be the name that Vercel does _not_ redirect. If Vercel sends `folix.in` to `www.folix.in` while the setting says `folix.in`, the two send a visitor back and forth for ever. Pick one in Vercel > Settings > Domains and use the same one in the setting. The app leads the other one to it.

### Subdomains: `PAGES_DOMAIN`

1. Own a domain. In Vercel: Project > Settings > Domains, add `folix.in` and `*.folix.in`.
2. A wildcard certificate needs Vercel to look after the DNS. Where you bought the domain, change the name servers to `ns1.vercel-dns.com` and `ns2.vercel-dns.com`. Move lines you need (mail, Resend) into Vercel's DNS first, or mail stops.
3. Set `PAGES_DOMAIN=folix.in` in Vercel (Production) and deploy again.

**Should it be the domain Folix itself lives at?** It works, and is the shortest. The careful way is a second one (as `github.io` is to `github.com`): if one person's page is ever reported as a scam, browsers may warn about every name under that domain, the app included. Subdomains need a pass, which keeps most of that away.

### Own domains: `VERCEL_DOMAINS_TOKEN`

1. Vercel > Account Settings > Tokens. Limit it to the team that owns the project, and give it an end date you will remember.
2. Set `VERCEL_DOMAINS_TOKEN` in Vercel, for Production only. `VERCEL_PROJECT_ID` is filled in by Vercel (Settings > Environment Variables > "Automatically expose System Environment Variables"). Set `VERCEL_TEAM_ID` when the project belongs to a team.
3. Set `CRON_SECRET`, or domains that become ready after their owner closed the window wait until they come back, and nobody notices one that has stopped working.
4. A project on the free plan holds 50 domains, and "www" counts as one: about 25 people. Pro has room for far more, and is needed for anything that is sold.

## How a request finds its page

`src/proxy.ts` looks at the name a request came to, and at nothing else (`lib/route-by-host.ts`, with tests):

| Name                                              | Answer                                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Folix's own, `*.vercel.app`, a network address    | The app, as ever                                                                    |
| `www.`, a reserved word or nonsense under our own | On to the app                                                                       |
| Any other                                         | `/` is the page. Counting a visit works. Every other path leads to `/`, or is a 404 |

So there is no sign-in, app or API at somebody's address. The page itself is `app/site/[host]`, which nobody can ask for directly. It is cached like the page at the free address.

What is different there: links to Folix are whole addresses, the icon is the first letter of the name, the strict https header is for a week and that name only, and nothing says Folix except the line in the footer, if that is shown.

## When a domain goes live

`server/addresses/check-domain.ts` looks at it while the editor is open (every 30 seconds in the first minutes with its window open, every two minutes otherwise, and on coming back to the tab), on "Look now", and once a day for two weeks.

1. **Proof.** A TXT line at `_folix.<domain>` with a code made from the account and the domain. Without it we ask nothing of Vercel, so nobody can fill the project with names that are not theirs, or take a domain that still points here from its last owner.
2. **Ours to answer for.** It is added to the Vercel project. When another Vercel project has it, Vercel wants one more line, and we show it.
3. **Pointing here.** Vercel says whether the DNS is right.

Then it is live, `www` leads to it, and search engines are told that it is the main address. If the same domain is proven for another page later, the newer proof wins.

## When a domain stops leading here

A domain can run out, or be pointed elsewhere. The daily job looks at up to 80 live ones, the longest unseen first. Opening the window looks as well.

- **At once:** the editor stops handing out the domain, and its window shows the line to put back.
- **After three bad daily looks:** the page names its subdomain or free address as the main one again, for search engines and on the cards. Nothing is removed.
- **The first good look** brings it all back.

When Vercel cannot answer (the token has run out, or it is busy), nothing is changed and nobody is told that their settings are wrong. The reason is in the log under `[domains]` or `[cleanup]`.

A domain is taken out of the Vercel project when it is removed, changed, or goes with its portfolio or account, whether it was live or still waiting, but only if we had added it (`custom_domains.held_at`).

## When a pass ends

Own addresses work for 14 more days (`PREMIUM_GRACE_DAYS`), and then lead to the free address with a temporary redirect. The settings stay, so a new pass brings them back. A cached page can outlast its time by up to ten minutes.

## Trying it on your computer

Set `PAGES_DOMAIN=localhost` in `apps/web/.env.local`, give yourself a pass (`pnpm premium:give <email> month`) and switch the subdomain on in Publish. Browsers open `http://shivam.localhost:3000` without any setup. Own domains need the real token.

## Good to know

- An owner's own visits count at their own address: they are signed in to Folix, not there.
- The address changes with the slug, so an old subdomain leads to the new free address while the slug is held.
- Names that mail and DNS use (`mail`, `smtp`, `send`, `ns1` and others) are reserved slugs.
