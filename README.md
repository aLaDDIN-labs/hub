# aLaDDIN Hub

Lab dashboard. Static site served by GitHub Pages at `/hub/` (no build step).

- Auth: Supabase email one-time code. Only current members in `public.lab_members` can read or write (row level security).
- Data: Supabase Postgres. The publishable key in `core.js` is public by design. Never commit service keys or secrets.
- Everything is self-hosted (fonts, supabase-js). The page only connects to the project's own Supabase (see CSP in `index.html`).

Files (all at repo root):
- `index.html`, `style.css` - markup and design
- `app.js` - start, login, session
- `core.js` - shared helpers and state
- `i18n.js` - Korean / English
- `nav.js` - view switching
- `home.js` - home (characters, modules, weekly panel)
- `weekly.js` - weekly tasks, projects, notes
- `status.js` - "이번 주 현황" (opened from Project channel)
- `plan.js` - weekly history and milestones
- `members.js`, `inventory.js` - members list, inventory
- `supabase.js` - bundled supabase-js
- `*.woff2` - fonts, `*.png` - images
