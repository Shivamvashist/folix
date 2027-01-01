# The admin API

How the admin panel (its own repository) reads numbers from Folix and changes things in it. The plan behind it, and what comes later: [ADMIN-PLAN.md](../planning/ADMIN-PLAN.md).

The contract is code: [`packages/schema/src/admin.ts`](../../packages/schema/src/admin.ts) (what goes in and out), [`admin-signature.ts`](../../packages/schema/src/admin-signature.ts) (how a request is signed) and [`admin-range.ts`](../../packages/schema/src/admin-range.ts) (time windows). Copy these three, with `admin-options.ts` and `theme-options.ts`, into the panel.

## 1. Who gets in

Only a server that holds a private key we know the public half of. There is no password, no shared secret, no session, no list of admin emails and no second way in.

- **Folix stores public keys only.** Whoever reads our settings, our code or our database still cannot sign a request.
- **Signing in to Folix as an admin does not open this API**, and a key does not open Folix.
- **Without keys it is not there.** While `ADMIN_API_KEYS` is empty every address below `/api/admin` answers 404.
- **One door.** One route file takes every method on every path and hands it to `admin-door.ts`. An endpoint cannot be reached past it, or forget a check.

What the door checks, in this order. The first four cost nothing and never touch the database:

| #   | Check                                                                                | Answer when it fails |
| --- | ------------------------------------------------------------------------------------ | -------------------- |
| 1   | Keys are set up at all                                                               | 404                  |
| 2   | No `Origin` and no `Cookie`: a browser has no business here                          | 401                  |
| 3   | All five headers, in the right shape, a key we know, a time within 60 seconds        | 401                  |
| 4   | A body of at most 16 KB, and the Ed25519 signature over everything that matters      | 401                  |
| 5   | The request was never used before (one database statement, so two copies cannot tie) | 401                  |
| 6   | The path and the method exist                                                        | 404, 405             |
| 7   | The key may do it: a `read` key changes nothing                                      | 403                  |
| 8   | Not too often: 240 reads and 30 changes a minute for each key                        | 429, `Retry-After`   |
| 9   | The input matches its schema, with nothing extra in it                               | 400                  |

Every 401 reads the same. The real reason is only in our log, under the `requestId` that comes with each answer. On the way out an answer passes through its schema, which drops whatever is not named there, so a new column can never leak. Answers are never cached, never indexed, and carry no CORS header.

## 2. Setting up a key

```powershell
pnpm admin:keys panel-2027 full
```

It prints two halves and keeps neither.

1. Put the line `panel-2027:full:...` into `ADMIN_API_KEYS` in Vercel (Production only) and redeploy. Several keys: a comma between them.
2. Put the private half into the settings of the panel's server. Never into a browser, a chat, a file in git, or this app.

Use a `read` key for drawing charts and a `full` key only where changes are made. A `read` key still sees names and email addresses, so it is a secret as well. Use other keys for local work and previews than for the live site. A signature is made for one address: a request for one site is worthless on another.

**Changing keys** (once a year, and when somebody leaves): make a new pair under a new name, add it beside the old one, redeploy, move the panel over, then take the old one out and redeploy.

**If a private key may have leaked:** take its line out of `ADMIN_API_KEYS` and redeploy. That ends it. Then read the log for changes made with it (`GET /audit`, `via` is the name of the key) and undo them.

**Kill switch:** delete `ADMIN_API_KEYS` and redeploy. The API is gone and Folix itself does not notice.

A key that is written wrongly stops the build with a message. It is never left out quietly.

## 3. Signing a request

```ts
const text = toSigningText({
  method, // 'GET'
  origin, // 'https://folix-in.vercel.app'
  path: toSigningPath(url), // '/api/admin/v1/users?search=shivam'
  bodyHash, // SHA-256 of the exact body, in lower case hex. Of nothing for a GET
  time, // seconds since 1970, as text
  nonce, // 22 to 64 random letters, new for each request
  key, // 'panel-2027'
  actor, // who pressed the button: an id from the panel, never an email
});
```

Sign `text` with Ed25519 and send:

| Header              | What                       |
| ------------------- | -------------------------- |
| `x-admin-key`       | The name of the key        |
| `x-admin-time`      | The time that was signed   |
| `x-admin-nonce`     | The nonce                  |
| `x-admin-actor`     | Who                        |
| `x-admin-signature` | The signature in base64url |

A full example is [`scripts/admin-call.mjs`](../../scripts/admin-call.mjs), which also tries the API from a terminal:

```powershell
$env:FOLIX_ADMIN_KEY_ID = "panel-2027"; $env:FOLIX_ADMIN_PRIVATE_KEY = "..."
pnpm admin:call GET overview
pnpm admin:call GET "users?search=shivam"
```

Rules for the panel: sign on the server only, follow no redirects, sign again (new time and nonce) for every retry, and use each name once in a query. A change says what should be, not what to do, so sending it twice does no harm.

## 4. What it can do

All below `/api/admin/v1`. A window is `from`, `to` (days, UTC, both count) and `interval` (`day`, `week`, `month`). Without them: the last 28 days. At most 400 days. Lists come with `limit` (1 to 100) and `nextCursor`.

| Method and path                         | What                                                                                                                                                                 |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /`                                 | The name of the project, what it can do and what this key may do. The panel shows only that                                                                          |
| `GET /overview`                         | Ten figures over time, each against the window before; how things stand now; visits by area and source; ways of signing up; use of templates; the most visited pages |
| `GET /ai`                               | Calls, tokens and cost over time, per call, by model, by outcome, by person, and since the start                                                                     |
| `GET /ai/calls`                         | Single calls with their cost                                                                                                                                         |
| `PUT /ai/prices`                        | What a model costs from a moment on. Older calls keep the price of their time                                                                                        |
| `GET /users`                            | Accounts. `search` looks at name, email, id and page address. `filter`: `all`, `banned`, `takenDown`, `admin`                                                        |
| `GET /users/:id`                        | One account: its pages with their figures, AI use, and what admins did with it. `canBeRestored` on a page says whether `restored` would work                         |
| `PUT /users/:id/status`                 | `banned` (with a `reason`) or `active`                                                                                                                               |
| `PUT /users/:id/pages/:pageId/status`   | `takenDown` (with a `reason`), `restored` (it was a mistake) or `released` (the owner may publish again). A page of another account is "not found"                   |
| `PUT /users/:id/pass`                   | `given` (with `pass`: `month` or `quarter`, and a `reference` made once per press, so a second try gives no second pass) or `ended`                                  |
| `GET /premium`                          | Which premium features people met, where and how far they went, in the last `days`; running passes; who wants one                                                    |
| `GET /templates`, `PUT /templates/:id`  | Which templates are on. `isLive`                                                                                                                                     |
| `GET /reports`, `POST /reports/dismiss` | Open reports by age, of the 50 pages with the most harmful ones                                                                                                      |
| `GET /audit`                            | Everything admins changed, here and in the app                                                                                                                       |

Every change needs a `note` of 3 to 500 characters. It is kept in the log and never shown to the person.

**Sending the same change twice does no harm.** The second answer is `changed: false`, and the log gets no second line. That also goes for `restored` and `released`. When the state has moved on in another way, such as `restored` for a page its owner has since taken offline, the answer is 409 with the reason. A page that is already down stays as it is: another reason for it changes nothing.

**Never in an answer:** sessions, network addresses, provider tokens, the text of messages, and the content of portfolios beyond the name.

## 5. What the changes do

- **Ban.** One date and one reason on the account. The person is signed out everywhere at once and cannot sign in again: the sign-in page says that they are banned, why, and where to write. Their pages, redirects, visit counts and message forms are off while the ban lasts. Nothing is deleted, and lifting it brings everything back. An admin cannot be banned, and a banned person cannot be made an admin. The ban is shown only to somebody who has proved that the account is theirs, never for typing in an email address.
- **Takedown.** The page answers 404 at once. The owner sees why in the editor and on the card, keeps the draft, and cannot publish anything until it ends.
- **Template off.** Nobody can choose it any more, and pages in it wear Ink at once. The owner is told on the card and in the editor, and can keep Ink or pick another. An editor that is open hears of it with its next save. The choice itself is kept, so switching the template on again brings the pages back, except those that were changed in the meantime. Ink cannot be switched off: the code refuses, and so does the database.
- **Reports dismissed.** They are closed without touching the page, and the log names the owner of the page, so it stands in that person's history.
- **The log** (`admin_audit`) is written in the same transaction as the change, so neither exists without the other. The database refuses to change or delete a row.

## 6. How the figures are made

- Days are UTC. Weeks start on Monday.
- **Visits to Folix:** once a day per browser session, for the area where it began. The browser sends one word for where it came from, never the address. Bots are left out. Somebody who blocks browser storage is not counted. Different visitors per day and month are counted as well ([numbers.md](numbers.md)), and are not in this API yet.
- **Active people:** accounts that opened the app that day. Kept for 13 months.
- **Sign-ups, pages made, first published, deleted:** counted by the database itself as it happens, so deleting an account does not change the past. For the time before migration 0007 only what still existed could be counted.
- **AI cost:** the tokens Google reports, with thinking included, times the price of that moment. `unpricedCalls` had no price and are missing from the sums. `uncountedCalls` ended without a figure, such as one that ran out of time. The invoice in Google Cloud is what counts; this follows it closely.

## 7. Adding something

1. The input and the answer go into `packages/schema/src/admin.ts`. Add; never rename or remove, or make a `v2`.
2. A query in `packages/db`. A change takes an `AdminActor` and calls `writeAudit` in its own transaction.
3. One entry in [`endpoints.ts`](../../apps/web/src/server/admin/endpoints.ts), and its feature in the manifest. The door does the rest.
4. A new kind of change is a new word in `ADMIN_ACTIONS`.
