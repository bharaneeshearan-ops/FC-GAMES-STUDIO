# FC Games Studio — Desktop Launcher

A native Windows app (like Steam or the Epic Games Launcher) that wraps your FC Games Studio web app in
its own window, plus adds the one thing a browser can never do: **actually launching local `.exe` files**
on your PC when you click Launch.

Your web app (the Vercel link) and this desktop app share the same Supabase account — sign in with either,
and your library/friends/store data is identical. Use whichever you like:
- **Browser** → works anywhere, no install, but can't launch local games (browsers can't run programs on
  your PC, by design — that's a security boundary, not a limitation of this app specifically).
- **Desktop app** → installs like Steam/Epic, has its own icon and window, and *can* launch local games,
  because it runs as a real Windows program instead of inside a browser sandbox.

## 1. One-time setup

```bash
cd desktop-launcher
cp .env.example .env
```

Fill in `.env`:
```
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-public-key
APP_URL=https://your-app.vercel.app
```
(Same Supabase values as the web app's `.env`. `APP_URL` is your deployed Vercel link — the desktop window
loads and displays your actual live site.)

```bash
npm install
```

## 2. Try it in development

```bash
npm start
```
This opens the sign-in window, then the main launcher window, without building an installer — good for
testing changes.

## 3. Build a real Windows installer

```bash
npm run dist
```
This produces a `.exe` installer under `dist/` (e.g. `FC Games Studio Setup 1.0.0.exe`) using
`electron-builder`. That installer is what you hand out — double-clicking it installs the app with a Start
Menu entry and Desktop shortcut, exactly like installing Steam or Epic.

## How local game launching actually works

1. You sign in once in the desktop app (separate from the browser session, but same account)
2. In the background, the app listens for `launch_events` rows via Supabase Realtime
3. When you click **Launch** on a game — whether from the desktop app's window *or* from a browser tab open
   to the same account — the desktop app (if running) sees the new `started` event and spawns the game's
   `exe_path` as a real Windows process
4. When you close the game, the desktop app writes back an `ended` event, which is what drives your
   playtime tracking and "last played" stats

This means: **the desktop app needs to be running in the background** for Launch buttons to actually start
anything. If it's not running, clicking Launch in the browser still records the session in the database
(so your library/stats stay consistent) — it just won't open the game, since a browser tab has no
permission to run programs on your machine.

## Distributing to other people

Anyone you send the installer to needs their own FC Games Studio account (or you invite them as a friend
after they sign up) — the installer itself doesn't contain your login, just the app. Each person signs in
with their own email/password the first time they open it.

## Icon / branding

`assets/icon.ico` and `assets/icon.png` are generated from your studio logo (`public/logo.png` in the main
project). If you update your logo later, regenerate these two files from the new image at the same sizes
(16, 32, 48, 64, 128, 256 px) and rebuild.
