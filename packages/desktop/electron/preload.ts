import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  // ── Dialog ────────────────────────────────────────────────────────────────
  showOpenDialog: (opts: any) => ipcRenderer.invoke("dialog:open", opts),
  showSaveDialog: (opts: any) => ipcRenderer.invoke("dialog:save", opts),

  // ── File system ───────────────────────────────────────────────────────────
  readFile: (path: string) => ipcRenderer.invoke("fs:read", path),
  writeFile: (path: string, data: string) => ipcRenderer.invoke("fs:write", path, data),
  readdir: (path: string) => ipcRenderer.invoke("fs:readdir", path),
  fileExists: (path: string) => ipcRenderer.invoke("fs:exists", path),

  // ── Notifications ─────────────────────────────────────────────────────────
  showNotification: (title: string, body: string) => ipcRenderer.invoke("notification:show", title, body),

  // ── Window controls ───────────────────────────────────────────────────────
  minimize: () => ipcRenderer.invoke("window:minimize"),
  maximize: () => ipcRenderer.invoke("window:maximize"),
  close: () => ipcRenderer.invoke("window:close"),
  hideWindow: () => ipcRenderer.invoke("window:hide"),
  showWindow: () => ipcRenderer.invoke("window:show"),
  setAlwaysOnTop: (v: boolean) => ipcRenderer.invoke("window:setAlwaysOnTop", v),

  // ── Shell ─────────────────────────────────────────────────────────────────
  openExternal: (url: string) => ipcRenderer.invoke("shell:openExternal", url),
  exec: (cmd: string) => ipcRenderer.invoke("shell:exec", cmd),

  // ── System Actions ────────────────────────────────────────────────────────
  launchApp: (appName: string) => ipcRenderer.invoke("system:launchApp", appName),
  openFolder: (folderPath: string) => ipcRenderer.invoke("system:openFolder", folderPath),
  searchFiles: (query: string, fileType?: string) => ipcRenderer.invoke("system:searchFiles", query, fileType),
  screenshot: () => ipcRenderer.invoke("system:screenshot"),
  systemInfo: () => ipcRenderer.invoke("system:info"),
  volume: (action: "up" | "down" | "mute" | "set", value?: number) => ipcRenderer.invoke("system:volume", action, value),

  // ── Assistant state ───────────────────────────────────────────────────────
  setListening: (state: boolean) => ipcRenderer.invoke("assistant:setListening", state),

  // ── Deep link / events ────────────────────────────────────────────────────
  onDeepLink: (cb: (url: string) => void) => {
    ipcRenderer.on("deep-link", (_, url) => cb(url));
    return () => ipcRenderer.removeAllListeners("deep-link");
  },
  onStartListening: (cb: () => void) => {
    ipcRenderer.on("tray:start-listening", cb);
    return () => ipcRenderer.removeAllListeners("tray:start-listening");
  },
  onNavigate: (cb: (route: string) => void) => {
    ipcRenderer.on("navigate", (_, route) => cb(route));
    return () => ipcRenderer.removeAllListeners("navigate");
  },
  onPushToTalk: (cb: () => void) => {
    ipcRenderer.on("shortcut:push-to-talk", cb);
    return () => ipcRenderer.removeAllListeners("shortcut:push-to-talk");
  },
});
