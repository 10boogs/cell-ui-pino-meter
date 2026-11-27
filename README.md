# Pino Meter

Pino Meter is a movie and TV review site. An admin publishes Pino's reviews; visitors can browse titles, see the community verdict, and join the conversation.

## Features

- Browse movie and TV reviews with Pino's written take and 1-8 slice rating.
- Signed-in users can leave one rating and written review per title, then edit their review.
- View the community's average rating and individual reviews.
- Add comments and threaded replies; visitors can comment without signing in.
- Admins can add, edit, and delete titles and Pino's reviews in the Command Center (`?admin=true`).

## Tech stack

- React, TypeScript, and Vite
- Supabase Auth and Postgres
- GitHub Pages for hosting

## Run locally

Requires Node.js 22 and npm.

```powershell
npm install
Copy-Item .env.example .env.local
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` using your Supabase project URL and anon/publishable key, then start the dev server:

```powershell
npm run dev
```

Do not use the Supabase `service_role` key in this frontend. `.env.local` is ignored by Git.

## Supabase setup

The app reads and writes Supabase data through the public client, so the project needs the tables, functions, grants, and row-level security policies used by the app.

SQL files in `supabase/reference/` are manual scripts for the Supabase SQL Editor, not automatically applied migrations. Review each script against your project's current schema before running it. `ratings-and-threaded-comments.sql` is marked as already applied to the original project and must not be rerun.

If using email confirmation or password recovery, add the deployed site URL to Supabase Auth's allowed redirect URLs:

```text
https://10boogs.github.io/cell-ui-pino-meter/
```

## Deploy

The GitHub Actions workflow in `.github/workflows/deploy.yml` builds and deploys the site to GitHub Pages whenever changes are pushed to `main`.

In the repository's **Settings → Secrets and variables → Actions**, add:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

In **Settings → Pages**, set the source to **GitHub Actions**. The published site is at <https://10boogs.github.io/cell-ui-pino-meter/>.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm run lint` | Run Oxlint |
| `npm run build` | Type-check and create the production build |
| `npm run preview` | Preview the production build locally |
