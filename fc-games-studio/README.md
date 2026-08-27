# FC Games Studio

A minimalist, dark-themed web game launcher hub — React + TypeScript + Tailwind + Supabase, matching the FC Games Studio PRD (v1.0).

Implements: auth (email/password, password reset), game library management (add/edit/remove, grid/list, search/filter, optional RAWG auto-fill), friends (requests, real-time presence, remove), one-on-one real-time chat, notifications, dashboard, settings (account, appearance, notifications, launcher token, danger zone), and search across games and users.

Not included (out of scope in the PRD, or requires a separate app): the actual Electron companion app that executes local `.exe` files — this repo only implements the **web layer** described in PRD section 5.8 (it writes/reads `launch_events` and exposes the Launcher Token; the companion app itself is a separate Electron project).

## 1. Set up Supabase

1. Open your Supabase project's SQL Editor.
2. Paste and run the contents of [`supabase/schema.sql`](supabase/schema.sql). This creates all tables, RLS policies, triggers, storage buckets, and enables Realtime.
3. In **Authentication > URL Configuration**, make sure your site URL / redirect URLs include your dev URL (e.g. `http://localhost:5173`) so password reset emails work.
4. Grab your Project URL and anon public key from **Project Settings > API**.

## 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
VITE_RAWG_API_KEY=            # optional, for cover art / genre auto-fill
```

## 3. Install and run

```bash
npm install
npm run dev
```

Visit `http://localhost:5173`. You'll land on `/login` — create an account via "Create an Account".

## 4. Build for production

```bash
npm run build
npm run preview
```

## Project structure

```
src/
  components/    # UI primitives, layout, and feature components (games, friends, chat, notifications)
  hooks/         # Supabase-backed data hooks (games, friends, chat, notifications)
  lib/           # supabase client, types, rawg helper, cn utility
  pages/         # one file per route (Login, Home, Library, Friends, Settings, ...)
  store/         # zustand stores: auth (session/profile) and UI (sidebar/chat/notifications panels)
supabase/
  schema.sql     # tables, RLS policies, triggers, storage buckets, realtime
```

## Desktop app (Windows installer, like Steam/Epic)

There's also a native desktop version — see [`desktop-launcher/README.md`](desktop-launcher/README.md). It
wraps this same web app in its own window and adds real local `.exe` launching, which a browser can't do.
Build it once with `npm run dist` inside `desktop-launcher/` and you get a real Windows installer to hand
out. Both the browser version and the desktop version share the same Supabase account.

## Notes on the desktop companion app

The web app writes a row to `launch_events` when the user clicks Launch, and the Electron companion in
`desktop-launcher/` (a separate app, included in this repo) does the rest:

1. Signs in with the same Supabase account as the web app (session persisted locally via `electron-store`).
2. Subscribes to `launch_events` via Supabase Realtime, filtered to that user.
3. On a `started` event, spawns the process at the game's `exe_path`.
4. Writes an `ended` event back when the process exits (a trigger in `schema.sql` automatically flips the
   user's profile status between `online` and `in_game` based on these events, which also drives the
   playtime stats shown in the Library).

## Design system

Colors, typography, spacing, and motion values are implemented in `tailwind.config.js` and `src/index.css`, matching PRD section 7 (Near-Black `#0D0D0D` background, Electric Red `#E8001A` accent, Inter for UI, JetBrains Mono for the Launcher Token and file paths).
