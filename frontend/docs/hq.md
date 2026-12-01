# /hq: private decision inbox

Private, single-user page at `/hq`. It lists every open `needs-jonto` issue across
`jon-tompkins` repos and lets Jonto answer them in one batch. Nothing on the public
site links to it.

## Access

- Sign in with GitHub. Only the account `jon-tompkins` is allowed. Anyone else gets
  "Not authorized" and no session.
- Logged out, `/hq` shows only a sign-in button, and `/api/hq/*` returns
  `401 {"error":"unauthorized"}`.
- Every `/hq` and `/api/hq/*` response sends `Cache-Control: private, no-store` and
  `X-Robots-Tag: noindex`. The page also has `<meta name="robots" content="noindex">`.
  There is no sitemap, and `robots.txt` deliberately does not mention `/hq`.

## Vercel environment variables (Production + Preview)

| Name | What |
| --- | --- |
| `HQ_GITHUB_CLIENT_ID` | GitHub OAuth app client ID (sign-in only, no scopes). |
| `HQ_GITHUB_CLIENT_SECRET` | GitHub OAuth app client secret. |
| `HQ_SESSION_SECRET` | 32+ random characters. Signs the session cookie. Rotate it to sign everyone out. |
| `HQ_GITHUB_TOKEN` | Server token that reads and answers asks. Fine-grained PAT owned by `jon-tompkins`, **All repositories** (or every repo that files asks), permissions **Issues: Read and write** and **Metadata: Read**. Never sent to the browser. |

GitHub OAuth app setup: Settings → Developer settings → OAuth Apps → New.
Homepage `https://www.jonto.xyz`, callback `https://www.jonto.xyz/api/hq/auth/callback`.
Preview deployments use a different origin, so sign-in only works on the production
domain unless a second OAuth app is registered for previews.

## What Submit does

For each picked answer, server-side with `HQ_GITHUB_TOKEN`:

1. Re-reads the issue. If it's closed or `needs-jonto` is gone, it reports
   "already answered" and writes nothing.
2. Checks the option still exists in the current issue body.
3. Comments `Jonto's decision (via HQ inbox, <date> ET): <key> — <label>`, plus the note.
4. Removes `needs-jonto`. Nothing else: no closing, merging, deploying or other labels.

If a decision comment already exists (an earlier submit failed after commenting), it
only removes the label. **Comment only** (offered when the bot's format couldn't be
read) posts the note and leaves `needs-jonto` on.

## Issue format

`lib/hq/parse.ts` reads the bots' existing format: `Ask`/`Context`, `Options` (lettered
bullets or one line `A … B … C …`, with `(pick)`, `(my pick)` or `(pick: reason)` marking
the bot's pick), `Default` and `Unblocks`. Headings (`## Options`), bold labels
(`**Options:**`) and plain labels (`Options:`) all work. If fewer than two options are
found, the card shows the whole body with Approve / Deny / Comment only.

## Not done yet

Non-GitHub asks (a private store for ops and personal decisions) are a follow-up. That
needs a database (Vercel Postgres or KV), so it waits for Jonto's yes.
