# Going live

What is left before Folix can go live, in plain words. Updated 29 Dec 2026, after checking the official advice of Vercel, Next.js, Neon, Resend, Google and OWASP (links at the end).

**Short answer:** the code is ready for a first launch. What is left is mostly accounts and settings, which only you can do. The app works without AI, so that can come later.

## 1. To put it online for yourself and a few friends

- [ ] **Neon:** a new, empty database for the live site. Not the one you develop with.
- [ ] **Vercel:** connect the repo ("Setting up Vercel" below).
- [ ] **Settings:** every name is in [`.env.example`](../../.env.example) in the root. The first group is required, and the build names whatever is missing.
- [ ] **One way to sign in.** GitHub keys are the quickest: no domain needed.
- [ ] **Try it on your own phone**, and in Safari if you can: sign in, build, publish, send yourself a message.

## 2. Before you open it to everyone

### Accounts and settings

- [ ] **Buy a domain.** Set it as `NEXT_PUBLIC_APP_URL`, and update the callback addresses at GitHub and Google.
- [ ] **Resend:** verify the domain (it asks for a few DNS records), and add a DMARC record too, or sign-in emails can land in spam. Send test emails to Gmail and Outlook.
- [ ] **Know the email limit.** Resend's free plan sends 100 emails a day. Email is one way to sign in, so the 101st person that day cannot use it. Offer Google and GitHub as well, or take the paid plan before you announce anything.
- [ ] **Google sign-in:** press **Publish app** in Google's console. While it says "Testing", it is meant for 100 test users. Folix asks only for name and email, so Google's long review is not needed.
- [ ] **`CRON_SECRET`:** starts the daily clean-up.
- [ ] **`GEMINI_API_KEY`:** reads uploaded CVs far better. Make it at aistudio.google.com/apikey in a project **with billing on**. On the free tier Google may use what is sent and people may read it, so it is not for real CVs. Set a monthly budget in Google Cloud, and redeploy after adding the key.
- [ ] **Make yourself admin** after your first sign-in, so you can take bad pages down (command below).
- [ ] **Make the GitHub repo private.** It was public on 29 Dec 2026. No keys were found in its history, but the docs describe weak spots. Keep it under your own account: Vercel's free plan does not deploy a private repo that belongs to a GitHub organisation.
- [ ] **One address only.** Once you have a domain, send the `www` and `.vercel.app` addresses to it (Vercel > Settings > Domains).
- [ ] **Replace the GitHub token** saved in this project's git settings. Turn on two-step sign-in for GitHub, Vercel, Neon, Resend, Google and the domain seller: whoever gets into one of these gets Folix.

### Legal

- [ ] **Read and approve `/privacy` and `/terms`**, and set `CONTACT_EMAIL`. No lawyer has read them. They say Folix is run by Shivam as one person, and is free.
- [ ] **Ask a lawyer about age.** The terms and the privacy policy no longer name a lowest age (30 Dec 2026). The law still applies without the sentence: India's data protection law (DPDP) treats everyone under 18 as a child and asks for a parent's consent, with those duties starting in May 2027, and Europe asks for consent at 13 to 16, by country.
- [ ] **Google's own age rule.** With a Gemini key, Google's terms do not allow a service that is aimed at people under 18 or that they are likely to use. The terms no longer name an age, so decide whether to bring back "18 or older" before switching it on.
- [ ] **Ask a lawyer about the figure in Mantle**, or make its mask less like a known comic character. It is drawn by us and never named, but it was modelled closely on a picture of one, and Folix is a public product (decision 217).
- [ ] **Name a country or law** in the terms if a lawyer advises it.

### Backups

- [ ] **Know how far back you can go.** Neon's free plan can restore the last 6 hours only. A mistake you notice the next day is final. Take the paid plan (7 days) or save a copy yourself every week.
- [ ] **Practise a restore once**, before you need it.
- [ ] **Protect the live branch** in Neon, so nobody resets it by accident.

### Knowing when something breaks

- [ ] **Sentry** or similar. Today errors are only in Vercel's logs, which are kept for a short time.
- [ ] **An uptime check** on the home page. Do **not** point it at `/api/health` on Neon's free plan: that wakes the database each time, and staying awake all month needs about 180 compute hours. The free plan has 100.
- [ ] **Spending alerts** in Vercel, Neon and Resend.

### Abuse

Free public pages attract scams, and one bad page can get the whole address marked as dangerous by browsers.

- [ ] **Look at `/app/moderation` every day** at first. Nothing tells you yet when a report arrives.
- [ ] **Google Search Console:** add the domain and give it `/sitemap.xml`. It shows how people find you, and writes to you if Google finds something harmful.
- [ ] **Vercel Firewall:** switch on its bot rules, in "log" mode first. The free plan includes one rate limit rule: use it on `/api/`. It is also what stops somebody asking for thousands of made-up addresses: our own limits count inside the app, the firewall stops them before they cost anything.

## 3. What the code already does

| Topic                | State                                                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rate limits          | Sign-in, sign-in emails, CV uploads, reports, visits, messages, address checks, downloads. One count for all servers. **No Upstash needed**      |
| Sessions             | 30 days from the last visit. Cookies are HTTP-only, secure and same-site. Checked in the database on every request, so signing out works at once |
| Other devices        | "Sign out everywhere else" in Settings                                                                                                           |
| Takedowns            | A page goes offline at once, and its owner cannot publish anything until you decide                                                              |
| Browser policy (CSP) | Pages load and send things only to Folix itself. One gap, on purpose: Next.js needs inline scripts (decision 189)                                |
| Input                | Checked on the server, everywhere. User text is never treated as code                                                                            |
| Personal data        | Download and delete in Settings. Old sessions and codes are cleared daily                                                                        |
| Releases             | Tests, a real build and the database changes are checked on GitHub. A failed release leaves the old one online                                   |

## 4. Still to build

Recommended before opening to everyone, in this order:

- [ ] **Error tracking** (needs a Sentry account).
- [ ] **An email to you when a page is reported**, and to the owner when a visitor writes (needs Resend). Without the second, people miss messages.
- [ ] **A speed check** on a real, slow phone.
- [ ] **A check against robots** on the sign-in form, if someone starts wasting your emails. Vercel BotID's basic check is free.

Can wait:

- [ ] **The admin panel**, in its own repository ([ADMIN-PLAN.md](ADMIN-PLAN.md)). Folix is ready for it. Until it exists leave `ADMIN_API_KEYS` out.
- [ ] **A limit on what the AI may cost in a day**, for all accounts together. Google's price doubles on 1 January 2027. Until then set a budget alert in Google Cloud.
- [ ] AI: writing the headline, bio and projects, the rewrite button, better CV reading, the interview (needs an Anthropic key and a spending limit).
- [ ] Photos in portfolios (needs Cloudflare R2).
- [ ] PostHog, to see how people use the app.
- [ ] **Premium addresses:** set up the wildcard and the token, then connect one domain of your own from start to end ([addresses.md](../engineering/addresses.md)).
- [ ] Payments. Vercel's free plan is for personal, non-commercial use, so move to Pro before you earn anything with Folix.

## Setting up Vercel

1. Import the GitHub repo and set **Root Directory** to `apps/web`. Leave everything else alone: `apps/web/vercel.json` sets the framework, the build command and the daily clean-up, and `package.json` sets Node 22.
2. Add the settings from [`.env.example`](../../.env.example) for **Production**.
3. For Preview use a different database, never the live one.
4. Deploy. The build creates the tables by itself.
5. Set the **Production Branch** to `prod` and the **function region** close to the database.
6. If you add or change a setting later, deploy again, or the sign-in page will not know about it.
7. Sign in once on the live site. Then, on your computer, with the live address of the database:

```powershell
$env:DATABASE_URL = "<live DATABASE_URL>"
pnpm admin:grant you@example.com
Remove-Item Env:DATABASE_URL
```

**A 404 after reloading a page?** That is a known problem of single-page apps (React with Vite, for example), where only `index.html` exists. The fix there is a rewrite to `/index.html`. Folix does not need it: Next.js answers every address itself. Do not add that rewrite here. If Folix ever shows Vercel's own 404, check that Root Directory is `apps/web`.

If a release goes wrong: Vercel > Deployments > an older one > **Instant Rollback**. It brings back the code, not the database.

## Where this comes from

- Vercel: [production checklist](https://vercel.com/docs/production-checklist), [firewall pricing](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing), [scheduled jobs](https://vercel.com/docs/cron-jobs/usage-and-pricing), [Hobby plan](https://vercel.com/docs/plans/hobby), [request headers](https://vercel.com/docs/headers/request-headers)
- Next.js: the production checklist and the CSP guide that come with the installed version
- Neon: [production checklist](https://neon.com/docs/get-started/production-checklist), [plans](https://neon.com/docs/introduction/plans)
- Resend: [limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits)
- Google: [who can use the app](https://support.google.com/cloud/answer/15549945?hl=en)
- OWASP: [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- India's DPDP Rules: [children's data](https://dpdpa.com/dpdpa2023/chapter-2/section9.html). This is commentary, not the official text. Ask a lawyer before you rely on it.

Prices and limits change. Check them on the day you sign up.
