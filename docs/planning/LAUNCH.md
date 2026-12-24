# Going live

What is left before Folix can go live. Updated 24 Dec 2026.

**Short answer:** the app works without AI. You could launch with the quick form and CV upload, and add the AI later. The lists below say what is needed for that first launch and what can wait.

## Your side

### Needed to go live

- [ ] **Buy a domain.** Page addresses, sign-in and email all depend on it.
- [ ] **Resend account.** Verify the domain there and create an API key. Without it nobody can sign in by email.
- [ ] **Vercel account.** Connect the GitHub repo.
- [ ] **A separate Neon database for production.** Today there is one database, and it is full of test data.
- [ ] **Decide which branch is live.** The work is on `prod`, but the automatic checks run on `main`.
- [ ] **Read and approve the privacy policy and terms** once they are written.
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

- [ ] Privacy policy and terms pages.
- [ ] Delete my account, and download my data.
- [ ] Rate limits on sign-in, reports, messages and visit counting (needs Upstash).
- [ ] A way to take down a bad page properly. Reports are saved, but there is no screen to act on them.
- [ ] Landing page text. It promises AI writing and an AI interview, which do not exist yet. Build them or change the words.
- [ ] A small Vercel setting for database connections.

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

## The order I would do it in

1. You: domain, Resend, Vercel, production database.
2. Code: legal pages, account deletion, landing page text, takedown.
3. You: Upstash. Code: rate limits.
4. Put it live for a few friends first.
5. Fix what they find, then open it to everyone.
6. Add the AI.
