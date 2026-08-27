const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const https = require("https");
const http = require("http");
const { spawn } = require("child_process");
const { createClient } = require("@supabase/supabase-js");
const Store = require("electron-store");
const WebSocket = require("ws");
const extractZip = require("extract-zip");
const Jimp = require("jimp");
const pngToIco = require("png-to-ico");
const config = require("./config");

const store = new Store({ name: "fc-games-launcher-session" });

// Supabase auth persistence backed by electron-store instead of browser localStorage,
// so the desktop app's login survives restarts.
const electronStoreAdapter = {
  getItem: (key) => Promise.resolve(store.get(key) ?? null),
  setItem: (key, value) => Promise.resolve(store.set(key, value)),
  removeItem: (key) => Promise.resolve(store.delete(key)),
};

const supabase = createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
  auth: {
    storage: electronStoreAdapter,
    persistSession: true,
    autoRefreshToken: true,
  },
  // Electron's bundled Node.js doesn't expose the native WebSocket global that
  // @supabase/realtime-js expects, so hand it the `ws` package explicitly.
  realtime: {
    transport: WebSocket,
  },
});

const APP_URL = config.APP_URL || "http://localhost:5173";
const ICON_PATH = path.join(__dirname, "assets", process.platform === "win32" ? "icon.ico" : "icon.png");

let loginWindow = null;
let mainWindow = null;
let realtimeChannel = null;
const runningProcesses = new Map(); // gameId -> child process

function openLoginWindow() {
  loginWindow = new BrowserWindow({
    width: 360,
    height: 420,
    resizable: false,
    frame: true,
    title: "FC Games Studio — Sign In",
    icon: ICON_PATH,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  loginWindow.setMenuBarVisibility(false);
  loginWindow.loadFile(path.join(__dirname, "login.html"));
}

function openMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 600,
    title: "FC Games Studio",
    icon: ICON_PATH,
    backgroundColor: "#171a21",
    webPreferences: {
      preload: path.join(__dirname, "preload-main.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.setMenuBarVisibility(false);
  // Always fetch a fresh copy of the site instead of relying on Chromium's disk cache,
  // so pushing changes to production shows up next time the app opens (or reloads).
  mainWindow.webContents.session.clearCache().finally(() => {
    mainWindow.loadURL(APP_URL, { extraHeaders: "pragma: no-cache\ncache-control: no-cache\n" });
  });

  // Manual "force refresh" shortcut in case the window is left open across a deploy.
  mainWindow.webContents.on("before-input-event", (_event, input) => {
    const isRefreshCombo = (input.control || input.meta) && input.shift && input.key.toLowerCase() === "r";
    if (isRefreshCombo) {
      mainWindow.webContents.session.clearCache().finally(() => {
        mainWindow.webContents.reloadIgnoringCache();
      });
    }
  });

  // Open any target="_blank" links (e.g. YouTube trailers) in the system browser
  // instead of a second Electron window.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  startLaunchListener();
}

/** Subscribes to this user's launch_events and actually spawns the local .exe on 'started'. */
async function startLaunchListener() {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return;

  if (realtimeChannel) supabase.removeChannel(realtimeChannel);

  realtimeChannel = supabase
    .channel(`desktop-launch-${userId}-${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "launch_events", filter: `owner_id=eq.${userId}` },
      async (payload) => {
        const ev = payload.new;
        if (ev.status !== "started") return;
        await launchLocalGame(ev.game_id, ev.owner_id);
      }
    )
    .subscribe();
}

async function launchLocalGame(gameId, ownerId) {
  const { data: game, error } = await supabase.from("games").select("*").eq("id", gameId).single();
  if (error || !game?.exe_path) {
    console.error("Could not find game or exe_path for launch event:", error);
    return;
  }

  if (runningProcesses.has(gameId)) {
    console.log("Game already running:", game.name);
    return;
  }

  try {
    const child = spawn(game.exe_path, [], { detached: false });
    runningProcesses.set(gameId, child);

    child.on("exit", async () => {
      runningProcesses.delete(gameId);
      // Close out the most recent open session for this game so playtime/status update.
      const { data: openEvent } = await supabase
        .from("launch_events")
        .select("*")
        .eq("game_id", gameId)
        .eq("owner_id", ownerId)
        .eq("status", "started")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (openEvent) {
        await supabase
          .from("launch_events")
          .update({ status: "ended", ended_at: new Date().toISOString() })
          .eq("id", openEvent.id);
      }
    });

    child.on("error", (err) => {
      console.error(`Failed to launch ${game.name}:`, err.message);
      runningProcesses.delete(gameId);
    });
  } catch (err) {
    console.error("Launch failed:", err);
  }
}

// ============================================================
// Real Steam-style download + install engine
// ============================================================

/** Where every installed game lives, e.g. C:\Users\you\AppData\Roaming\FC Games Studio\InstalledGames */
function installRoot() {
  const dir = path.join(app.getPath("userData"), "InstalledGames");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Turns a game title into a safe folder name. */
function sanitizeFolderName(name) {
  return (
    String(name)
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, " ")
      .trim()
      .slice(0, 100) || "game"
  );
}

function sendProgress(gameId, payload) {
  if (mainWindow) mainWindow.webContents.send("launcher:download-progress", { gameId, ...payload });
}

/** Downloads a URL to disk, following redirects, reporting progress as it goes. */
function downloadToFile(url, destPath, gameId) {
  return new Promise((resolve, reject) => {
    const doRequest = (currentUrl, redirectsLeft) => {
      const client = currentUrl.startsWith("https:") ? https : http;
      client
        .get(currentUrl, (res) => {
          // Follow redirects (Supabase Storage signed URLs, Google Drive, etc. all redirect).
          if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
            res.resume();
            if (redirectsLeft <= 0) return reject(new Error("Too many redirects"));
            return doRequest(new URL(res.headers.location, currentUrl).toString(), redirectsLeft - 1);
          }
          if (res.statusCode !== 200) {
            res.resume();
            return reject(new Error(`Download failed with status ${res.statusCode}`));
          }

          const totalBytes = parseInt(res.headers["content-length"] || "0", 10);
          let downloadedBytes = 0;
          const fileStream = fs.createWriteStream(destPath);

          res.on("data", (chunk) => {
            downloadedBytes += chunk.length;
            const percent = totalBytes ? Math.round((downloadedBytes / totalBytes) * 100) : null;
            sendProgress(gameId, { phase: "downloading", percent, downloadedBytes, totalBytes });
          });

          res.pipe(fileStream);
          fileStream.on("finish", () => fileStream.close(() => resolve()));
          fileStream.on("error", reject);
        })
        .on("error", reject);
    };
    doRequest(url, 5);
  });
}

/** Recursively finds the best-guess .exe inside an extracted game folder. */
function findExecutable(dir) {
  const skipNames = /^(unitycrashhandler|crashpad_handler|ue4prereqsetup|vc_redist|dxsetup|unins)/i;
  const candidates = [];

  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".exe") && !skipNames.test(entry.name)) {
        candidates.push(full);
      }
    }
  }
  walk(dir);
  if (candidates.length === 0) return null;
  // Prefer the largest .exe — the real game binary is almost always bigger than helper tools.
  candidates.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size);
  return candidates[0];
}

/** Fetches a URL into memory (follows redirects) — used to pull the cover image for the shortcut icon. */
function fetchBuffer(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https:") ? https : http;
    client
      .get(url, (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) return reject(new Error("Too many redirects"));
          return resolve(fetchBuffer(new URL(res.headers.location, url).toString(), redirectsLeft - 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`Fetch failed with status ${res.statusCode}`));
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks)));
        res.on("error", reject);
      })
      .on("error", reject);
  });
}

/** Builds a .ico from the listing's cover image and drops a real desktop shortcut pointing at the game's
 * exe — so after install, double-clicking the game's icon on the Desktop launches it directly.
 * Windows-only (shell.writeShortcutLink has no effect on other platforms). Never throws — a shortcut
 * failure shouldn't fail the install itself. */
async function createDesktopShortcut(title, exePath, coverUrl) {
  if (process.platform !== "win32" || !coverUrl) return;
  try {
    const iconDir = path.join(app.getPath("userData"), "icons");
    if (!fs.existsSync(iconDir)) fs.mkdirSync(iconDir, { recursive: true });
    const folderName = sanitizeFolderName(title);
    const icoPath = path.join(iconDir, `${folderName}.ico`);

    const imageBuffer = await fetchBuffer(coverUrl);
    const image = await Jimp.read(imageBuffer);
    image.cover(256, 256); // crop-to-fill so non-square covers don't look squashed as an icon
    const pngBuffer = await image.getBufferAsync(Jimp.MIME_PNG);
    const icoBuffer = await pngToIco(pngBuffer);
    fs.writeFileSync(icoPath, icoBuffer);

    const shortcutPath = path.join(app.getPath("desktop"), `${folderName}.lnk`);
    shell.writeShortcutLink(shortcutPath, "create", {
      target: exePath,
      icon: icoPath,
      iconIndex: 0,
      description: title,
    });
  } catch (err) {
    console.error(`Failed to create desktop shortcut for ${title}:`, err.message);
  }
}

ipcMain.handle("launcher:download-game", async (_event, { gameId, title, url, coverUrl }) => {
  const folderName = sanitizeFolderName(title);
  const gameDir = path.join(installRoot(), folderName);
  const tempZipPath = path.join(installRoot(), `${folderName}.download.zip`);

  try {
    if (!url) throw new Error("This listing has no game file to download.");

    sendProgress(gameId, { phase: "downloading", percent: 0 });
    await downloadToFile(url, tempZipPath, gameId);

    sendProgress(gameId, { phase: "extracting", percent: null });
    if (fs.existsSync(gameDir)) fs.rmSync(gameDir, { recursive: true, force: true });
    fs.mkdirSync(gameDir, { recursive: true });
    await extractZip(tempZipPath, { dir: gameDir });

    fs.unlink(tempZipPath, () => {});

    const exePath = findExecutable(gameDir);
    if (!exePath) throw new Error("Extracted the game, but couldn't find a .exe inside it.");

    await createDesktopShortcut(title, exePath, coverUrl);

    sendProgress(gameId, { phase: "done", percent: 100, exePath });
    return { success: true, exePath };
  } catch (err) {
    fs.unlink(tempZipPath, () => {});
    sendProgress(gameId, { phase: "error", error: err.message });
    return { success: false, error: err.message };
  }
});

ipcMain.handle("launcher:uninstall-game", async (_event, title) => {
  try {
    const folderName = sanitizeFolderName(title);
    const gameDir = path.join(installRoot(), folderName);
    if (fs.existsSync(gameDir)) fs.rmSync(gameDir, { recursive: true, force: true });

    const shortcutPath = path.join(app.getPath("desktop"), `${folderName}.lnk`);
    if (fs.existsSync(shortcutPath)) fs.unlinkSync(shortcutPath);
    const icoPath = path.join(app.getPath("userData"), "icons", `${folderName}.ico`);
    if (fs.existsSync(icoPath)) fs.unlinkSync(icoPath);

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle("launcher:sign-in", async (_event, email, password) => {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  loginWindow?.close();
  loginWindow = null;
  openMainWindow();
  return { error: null };
});

app.whenReady().then(async () => {
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    openMainWindow();
  } else {
    openLoginWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) openMainWindow();
      else openLoginWindow();
    });
  }
});