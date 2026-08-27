const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("launcherAPI", {
  signIn: (email, password) => ipcRenderer.invoke("launcher:sign-in", email, password),
});
