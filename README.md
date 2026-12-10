# aLaDDIN Hub

Lab dashboard (inventory first). Static site served by GitHub Pages at `/hub/`.

- Auth: Supabase email magic link. Only emails in `public.lab_members` can read or write.
- Data: Supabase Postgres with row level security. The publishable key in `app.js` is public by design.
- Never commit service keys or secrets to this repository.
