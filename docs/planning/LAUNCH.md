# Going live

What is left before Folix can go live. Updated 26 Dec 2026.

**Short answer:** the app works without AI. You could launch with the quick form and CV upload, and add the AI later. The lists below say what is needed for that first launch and what can wait.

## Your side

### Needed to go live

- [ ] **Buy a domain.** Page addresses, sign-in and email all depend on it.
- [ ] **Resend account.** Verify the domain there and create an API key. Without it nobody can sign in by email.
- [ ] **Vercel account.** Connect the GitHub repo. The settings are under "Setting up Vercel" below.
- [ ] **A separate Neon database for production.** Today there is one database, and it is full of test data.
- [ ] **Read and approve the privacy policy and terms** (`/privacy` and `/terms`). Things I assumed:
  - Folix is run by Shivam, as one person and not a company.
  - The lowest age is 16.
  - It is free today.
  - No country or law is named.
  - No lawyer has read them.
- [ ] **Choose a contact email address** and set it as `CONTACT_EMAIL`. It is shown publicly on both pages. Until it is set, they say they are a draft.
- [ ] **Make yourself admin** after your first sign-in on the live site, so you can take bad pages down (command below).
- [ ] **Try it on your own phone**, and in Safari if you can.

### Good to have soon after

- [ ] **Google sign-in keys.**
- [ ] **GitHub sign-in keys.**
- [ ] **Upstash account.** Stops people from flooding forms.
- [ ] **Sentry account.** Tells us when something breaks.

### Can wait

- [ ] **Anthropic API key.** Needed for AI writing and the AI interview.
- [ ] **Cloudflare R2.** Needed to store files and photos.
- [ ] **PostHog.** Shows how people use the app.

## Not ready in the code

### Must be done before launch

- [ ] Rate limits on reports, visit counting and CV uploads (needs Upstash). Messages are limited already. Sign-in is too, but per server.
- [ ] A decision on what happens to an account after a page is taken down ([REVIEW.md](REVIEW.md), question 1).

Done on 25 and 26 Dec:

- [x] Privacy policy and terms pages.
- [x] Delete my account, and download my data.
- [x] A screen to take down a bad page, at `/app/moderation`.
- [x] Landing page text. It no longer promises AI writing or an interview.
- [x] The Vercel setting for database connections.
- [x] Automatic checks run on `prod`.
- [x] A review of the whole repo: [REVIEW.md](REVIEW.md).
- [x] A message box in every template.

### Should be done soon after

- [ ] Email the owner when a visitor sends a message. Today it only shows in the dashboard.
- [ ] Error tracking (needs Sentry).
- [ ] A stricter browser security policy (CSP).
- [ ] A speed check on a real, slow phone.

### Can wait

- [ ] AI writing of the headline, bio and projects.
- [ ] AI rewrite button in the editor.
- [ ] AI reading of CVs. Simple rules do it today.
- [ ] AI interview. Only a preview screen exists.
- [ ] Photos and images in portfolios.
- [ ] Custom domains and payments.

## Setting up Vercel

1. Import the GitHub repo and set **Root Directory** to `apps/web`. Leave the build command alone: the repo sets it.
2. Set the **Production Branch** to `prod`.
3. Set the **function region** close to the production database.
4. Add these for Production: `NEXT_PUBLIC_APP_URL` (the domain, no slash at the end), `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` (direct), `BETTER_AUTH_SECRET` (a new one), `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_EMAIL`.
5. For Preview use a different database, never the production one.
6. Deploy. The build creates the tables by itself. If you add a key later, deploy again, or the sign-in page will not know about it.
7. Sign in once on the live site. Then, on your computer, with the production address of the database:

```powershell
$env:DATABASE_URL = "<production DATABASE_URL>"
pnpm admin:grant you@example.com
Remove-Item Env:DATABASE_URL
```

## The order I would do it in

1. You: domain, Resend, Vercel, production database.
2. You: approve the legal text and set `CONTACT_EMAIL`.
3. You: Upstash. Code: rate limits.
4. Put it live for a few friends first.
5. Fix what they find, then open it to everyone.
6. Add the AI.
