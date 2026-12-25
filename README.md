# Bookself

A cosy reading tracker: a virtual bookshelf, page-by-page progress, voice or typed notes after each
reading session, and an end-of-book rating, review and AI-written look back at your thoughts.

Built with Next.js, Postgres and Google sign-in. Each Google account gets its own private shelf.

## Deploying on Railway

1. **Database** – add a PostgreSQL service to the project (done).
2. **Variables** on the `Alex-books` service:
   | Name | Value |
   |---|---|
   | `DATABASE_URL` | `${{Postgres-R0yO.DATABASE_URL}}` (use "Add Reference" → your Postgres) |
   | `PORT` | `8080` |
   | `NEXTAUTH_SECRET` | any long random string |
   | `NEXTAUTH_URL` | the domain from step 3, e.g. `https://alex-books-production.up.railway.app` |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from Google Cloud (below) |
   | `ANTHROPIC_API_KEY` | optional – turns on "Summarise my thoughts" |
   | `LOVE_NOTE_EMAIL` | optional – the one Google email that sees the private welcome note, and has every shelf decoration unlocked plus the Madeira collection |
   | `ADMIN_EMAIL` | optional – who gets the admin page at `/admin` and everything unlocked; defaults to `LOVE_NOTE_EDITOR_EMAIL` |
   | `LOVE_NOTE_EDITOR_EMAIL` | optional – the Google email that can edit that note at `/note` |
   | `BUDDY_READS_EMAILS` | optional – emails that can start buddy reads (hidden for everyone else) |
   | `AI_DAILY_LIMIT` | optional – Claude requests per reader per day (default 40) |
   | `AI_DAILY_TOTAL_LIMIT` | optional – Claude requests per day for everyone together (default 500) |
   | `SUPPORT_EMAIL` | contact address shown on the privacy page; needed before a public launch |
   | `BOOK_API_CONTACT` | optional – contact sent to Open Library with book searches |
   | `APPLE_APP_ID` | the phone app's id; switches on Sign in with Apple in the phone app |
   | `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | all four switch on Sign in with Apple |
3. **Settings → Networking → Generate Domain**, port `8080`.
4. **Google sign-in** – in Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID
   (Web application). Authorised redirect URI: `<NEXTAUTH_URL>/api/auth/callback/google`. While the OAuth
   consent screen is in "Testing", add each reader's Gmail address as a test user.

Tables are created automatically on first run.

## Practice

App two, at `/practice`. It shares accounts and books with the library and turns a book into a skill: a few small steps to
try in real life. The rules for when steps open, repeat and take root are in `lib/practice.ts`.

## Phone app

See `mobile/README.md`.

## Tests

`npm test` checks the importers and the Practice rules.

## Local development

```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev
```
