export interface ElectronAPI {
  // Dialog
  showOpenDialog: (opts: any) => Promise<string[]>;
  showSaveDialog: (opts: any) => Promise<string | null>;

  // File system
  readFile: (path: string) => Promise<string>;
  writeFile: (path: string, data: string) => Promise<void>;
  readdir: (path: string) => Promise<{ name: string; isDir: boolean }[]>;
  fileExists: (path: string) => Promise<boolean>;

  // Notifications
  showNotification: (title: string, body: string) => Promise<void>;

  // Window controls
  minimize: () => Promise<void>;
  maximize: () => Promise<void>;
  close: () => Promise<void>;
  hideWindow: () => Promise<void>;
  showWindow: () => Promise<void>;
  setAlwaysOnTop: (v: boolean) => Promise<void>;

  // Shell
  openExternal: (url: string) => Promise<void>;
  exec: (cmd: string) => Promise<{ success: boolean; output: string; error: string }>;

  // System Actions
  launchApp: (appName: string) => Promise<{ success: boolean; message: string }>;
  openFolder: (folderPath: string) => Promise<{ success: boolean; path?: string; error?: string }>;
  searchFiles: (query: string, fileType?: string) => Promise<{ success: boolean; files: string[]; error?: string }>;
  screenshot: () => Promise<{ success: boolean; path?: string; error?: string }>;
  systemInfo: () => Promise<{ platform: string; arch: string; version: string; home: string; username: string }>;
  volume: (action: "up" | "down" | "mute" | "set", value?: number) => Promise<{ success: boolean; error?: string }>;

  // Assistant state
  setListening: (state: boolean) => Promise<void>;

  // Events
  onDeepLink: (cb: (url: string) => void) => () => void;
  onStartListening: (cb: () => void) => () => void;
  onNavigate: (cb: (route: string) => void) => () => void;
  onPushToTalk: (cb: () => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export function getDesktopAPI(): ElectronAPI | null {
  return window.electronAPI ?? null;
}
