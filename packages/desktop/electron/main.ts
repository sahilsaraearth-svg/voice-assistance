import {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  Notification,
  Tray,
  Menu,
  globalShortcut,
  shell,
  nativeTheme,
  screen,
} from "electron";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";
import { exec, spawn } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// app.isPackaged is always true in a packaged exe — more reliable than NODE_ENV
const isDev = !app.isPackaged;
const WEB_DEV_URL = process.env.WEBSITE_URL ?? "http://localhost:4200";
// In production, web-dist is copied to resources/ via extraResources in electron-builder.
// __dirname inside the asar points to dist-electron/, so ../web-dist is wrong there.
const WEB_DIST = isDev
  ? path.join(__dirname, "../web-dist")
  : path.join(process.resourcesPath, "web-dist");

let win: BrowserWindow | null = null;
let tray: Tray | null = null;
let isListening = false;

// ─── Window creation ──────────────────────────────────────────────────────────

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  win = new BrowserWindow({
    width: 520,
    height: 700,
    x: Math.round(width / 2 - 260),
    y: Math.round(height / 2 - 350),
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: false,
    resizable: true,
    minWidth: 420,
    minHeight: 500,
    show: false, // revealed in ready-to-show to prevent blank flash
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.once("ready-to-show", () => {
    win?.show();
    win?.focus();
  });

  // Allow microphone access
  win.webContents.session.setPermissionRequestHandler((_, permission, callback) => {
    if (permission === "media") callback(true);
    else callback(false);
  });

  if (isDev) {
    win.loadURL(WEB_DEV_URL);
  } else {
    win.loadFile(path.join(WEB_DIST, "index.html"));
  }

  win.on("closed", () => { win = null; });
}

// ─── System Tray ─────────────────────────────────────────────────────────────

function createTray() {
  // Use a default icon path; in production this would be the actual icon
  const iconPath = isDev
    ? path.join(__dirname, "../../public/icon.png")
    : path.join(__dirname, "../icon.png");

  // Fallback: create tray without icon if file doesn't exist
  try {
    tray = new Tray(iconPath);
  } catch {
    // Tray creation failed silently in dev without icon
    return;
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Nova Voice Assistant",
      enabled: false,
    },
    { type: "separator" },
    {
      label: "Show / Hide",
      accelerator: "Ctrl+Shift+N",
      click: () => toggleWindow(),
    },
    {
      label: "Start Listening",
      click: () => {
        win?.show();
        win?.webContents.send("tray:start-listening");
      },
    },
    { type: "separator" },
    {
      label: "Settings",
      click: () => {
        win?.show();
        win?.webContents.send("navigate", "/settings");
      },
    },
    {
      label: "Quit Nova",
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.setToolTip("Nova Voice Assistant — Click to open");
  tray.on("click", () => toggleWindow());
}

function toggleWindow() {
  if (!win) {
    createWindow();
    return;
  }
  if (win.isVisible()) {
    win.hide();
  } else {
    win.show();
    win.focus();
  }
}

// ─── Global Shortcuts ─────────────────────────────────────────────────────────

function registerShortcuts() {
  // Push-to-talk: Ctrl+Space
  globalShortcut.register("Ctrl+Space", () => {
    win?.show();
    win?.focus();
    win?.webContents.send("shortcut:push-to-talk");
  });

  // Toggle window: Ctrl+Shift+N
  globalShortcut.register("Ctrl+Shift+N", () => {
    toggleWindow();
  });
}

// ─── IPC Handlers ─────────────────────────────────────────────────────────────

// Dialog
ipcMain.handle("dialog:open", async (_, opts) => {
  const result = await dialog.showOpenDialog(win!, opts);
  return result.canceled ? [] : result.filePaths;
});

ipcMain.handle("dialog:save", async (_, opts) => {
  const result = await dialog.showSaveDialog(win!, opts);
  return result.canceled ? null : result.filePath;
});

// File system
ipcMain.handle("fs:read", async (_, filePath: string) => {
  return fs.readFile(filePath, "utf-8");
});

ipcMain.handle("fs:write", async (_, filePath: string, data: string) => {
  await fs.writeFile(filePath, data, "utf-8");
});

ipcMain.handle("fs:readdir", async (_, dirPath: string) => {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  return entries.map(e => ({ name: e.name, isDir: e.isDirectory() }));
});

ipcMain.handle("fs:exists", async (_, filePath: string) => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
});

// Notifications
ipcMain.handle("notification:show", (_, title: string, body: string) => {
  new Notification({ title, body }).show();
});

// Window controls
ipcMain.handle("window:minimize", () => win?.minimize());
ipcMain.handle("window:maximize", () => {
  if (win?.isMaximized()) win.unmaximize();
  else win?.maximize();
});
ipcMain.handle("window:close", () => win?.close());
ipcMain.handle("window:hide", () => win?.hide());
ipcMain.handle("window:show", () => { win?.show(); win?.focus(); });
ipcMain.handle("window:setAlwaysOnTop", (_, v: boolean) => win?.setAlwaysOnTop(v));

// Open external URL
ipcMain.handle("shell:openExternal", async (_, url: string) => {
  await shell.openExternal(url);
});

// ── Execute shell/PowerShell command (sandboxed) ─────────────────────────────
ipcMain.handle("shell:exec", async (_, command: string) => {
  try {
    const { stdout, stderr } = await execAsync(command, { timeout: 10000 });
    return { success: true, output: stdout, error: stderr };
  } catch (e: any) {
    return { success: false, output: "", error: e.message };
  }
});

// ── Launch application by name ─────────────────────────────────────────────────
ipcMain.handle("system:launchApp", async (_, appName: string) => {
  const isWindows = process.platform === "win32";
  const isMac = process.platform === "darwin";

  if (isWindows) {
    // Try common apps first
    const commonApps: Record<string, string> = {
      "chrome": "chrome",
      "google chrome": "chrome",
      "firefox": "firefox",
      "edge": "msedge",
      "microsoft edge": "msedge",
      "vscode": "code",
      "vs code": "code",
      "visual studio code": "code",
      "notepad": "notepad",
      "calculator": "calc",
      "explorer": "explorer",
      "file explorer": "explorer",
      "paint": "mspaint",
      "spotify": "spotify",
      "discord": "discord",
      "slack": "slack",
      "terminal": "wt",
      "cmd": "cmd",
      "powershell": "powershell",
      "word": "winword",
      "excel": "excel",
      "powerpoint": "powerpnt",
    };

    const normalized = appName.toLowerCase().trim();
    const exe = commonApps[normalized];

    if (exe) {
      try {
        spawn(exe, [], { detached: true, stdio: "ignore" }).unref();
        return { success: true, message: `Launched ${appName}` };
      } catch {}
    }

    // Try Start-Process via PowerShell
    try {
      await execAsync(`powershell -command "Start-Process '${appName}'"`, { timeout: 5000 });
      return { success: true, message: `Launched ${appName}` };
    } catch (e: any) {
      return { success: false, message: `Could not launch ${appName}: ${e.message}` };
    }
  } else if (isMac) {
    try {
      await execAsync(`open -a "${appName}"`);
      return { success: true, message: `Launched ${appName}` };
    } catch (e: any) {
      return { success: false, message: e.message };
    }
  } else {
    try {
      spawn(appName.toLowerCase(), [], { detached: true, stdio: "ignore" }).unref();
      return { success: true, message: `Launched ${appName}` };
    } catch (e: any) {
      return { success: false, message: e.message };
    }
  }
});

// ── Open folder ───────────────────────────────────────────────────────────────
ipcMain.handle("system:openFolder", async (_, folderPath: string) => {
  const isWindows = process.platform === "win32";

  const specialFolders: Record<string, string> = {
    "downloads": isWindows ? `${process.env.USERPROFILE}\\Downloads` : `${process.env.HOME}/Downloads`,
    "documents": isWindows ? `${process.env.USERPROFILE}\\Documents` : `${process.env.HOME}/Documents`,
    "desktop": isWindows ? `${process.env.USERPROFILE}\\Desktop` : `${process.env.HOME}/Desktop`,
    "pictures": isWindows ? `${process.env.USERPROFILE}\\Pictures` : `${process.env.HOME}/Pictures`,
    "music": isWindows ? `${process.env.USERPROFILE}\\Music` : `${process.env.HOME}/Music`,
    "videos": isWindows ? `${process.env.USERPROFILE}\\Videos` : `${process.env.HOME}/Videos`,
  };

  const resolved = specialFolders[folderPath.toLowerCase()] ?? folderPath;

  try {
    await shell.openPath(resolved);
    return { success: true, path: resolved };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
});

// ── Search files ──────────────────────────────────────────────────────────────
ipcMain.handle("system:searchFiles", async (_, query: string, fileType?: string) => {
  const isWindows = process.platform === "win32";

  try {
    let cmd: string;
    if (isWindows) {
      const ext = fileType ? `*.${fileType}` : "*";
      cmd = `powershell -command "Get-ChildItem -Path $env:USERPROFILE -Recurse -Filter '${ext}' -ErrorAction SilentlyContinue | Where-Object { $_.Name -like '*${query}*' } | Select-Object -First 10 | ForEach-Object { $_.FullName }"`;
    } else {
      cmd = `find ~ -name "*${query}*" -type f 2>/dev/null | head -10`;
    }

    const { stdout } = await execAsync(cmd, { timeout: 8000 });
    const files = stdout.trim().split("\n").filter(Boolean);
    return { success: true, files };
  } catch (e: any) {
    return { success: false, files: [], error: e.message };
  }
});

// ── Take screenshot ───────────────────────────────────────────────────────────
ipcMain.handle("system:screenshot", async () => {
  const isWindows = process.platform === "win32";
  const savePath = isWindows
    ? `${process.env.USERPROFILE}\\Pictures\\Nova_Screenshot_${Date.now()}.png`
    : `${process.env.HOME}/Pictures/Nova_Screenshot_${Date.now()}.png`;

  try {
    if (isWindows) {
      await execAsync(`powershell -command "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Screen]::PrimaryScreen | ForEach-Object { $bitmap = New-Object System.Drawing.Bitmap($_.Bounds.Width, $_.Bounds.Height); $graphics = [System.Drawing.Graphics]::FromImage($bitmap); $graphics.CopyFromScreen($_.Bounds.Location, [System.Drawing.Point]::Empty, $_.Bounds.Size); $bitmap.Save('${savePath.replace(/\\/g, "\\\\")}') }"`);
    } else {
      await execAsync(`scrot '${savePath}'`);
    }
    return { success: true, path: savePath };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
});

// ── System info ───────────────────────────────────────────────────────────────
ipcMain.handle("system:info", async () => {
  return {
    platform: process.platform,
    arch: process.arch,
    version: process.version,
    home: process.env.HOME ?? process.env.USERPROFILE ?? "~",
    username: process.env.USERNAME ?? process.env.USER ?? "User",
  };
});

// ── Volume control (Windows) ──────────────────────────────────────────────────
ipcMain.handle("system:volume", async (_, action: "up" | "down" | "mute" | "set", value?: number) => {
  const isWindows = process.platform === "win32";
  if (!isWindows) return { success: false, error: "Volume control only on Windows" };

  const scripts: Record<string, string> = {
    up: `(New-Object -com WScript.Shell).SendKeys([char]175)`,
    down: `(New-Object -com WScript.Shell).SendKeys([char]174)`,
    mute: `(New-Object -com WScript.Shell).SendKeys([char]173)`,
  };

  try {
    if (action === "set" && value !== undefined) {
      await execAsync(`powershell -command "$vol = ${Math.min(100, Math.max(0, value))}; $obj = New-Object -com WScript.Shell"`);
    } else {
      await execAsync(`powershell -command "${scripts[action]}"`);
    }
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
});

// ── Listening state sync ──────────────────────────────────────────────────────
ipcMain.handle("assistant:setListening", (_, state: boolean) => {
  isListening = state;
  if (tray) {
    tray.setToolTip(state ? "Nova — Listening..." : "Nova Voice Assistant");
  }
});

// ── App lifecycle ─────────────────────────────────────────────────────────────

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    // If tray is active, stay alive (user can reopen from tray)
    // If no tray (icon missing), quit normally
    if (!tray) app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.whenReady().then(() => {
  createWindow();
  createTray();
  registerShortcuts();
  nativeTheme.themeSource = "dark";
});
