const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("launcherAPI", {
  isDesktop: true,

  /** Downloads a game's file and extracts it into a managed install folder.
   * Resolves with { success, exePath } or { success: false, error }. */
  downloadGame: (opts) => ipcRenderer.invoke("launcher:download-game", opts),

  /** Subscribe to progress updates for an in-flight download. Returns an unsubscribe function. */
  onDownloadProgress: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("launcher:download-progress", listener);
    return () => ipcRenderer.removeListener("launcher:download-progress", listener);
  },

  /** Removes a previously installed game's files from disk. */
  uninstallGame: (gameId) => ipcRenderer.invoke("launcher:uninstall-game", gameId),
});