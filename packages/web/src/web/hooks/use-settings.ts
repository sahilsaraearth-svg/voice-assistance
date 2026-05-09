import { useState, useCallback, useEffect } from "react";

export interface Settings {
  wakeWord: string;
  openrouterApiKey: string;
  braveApiKey: string;
  selectedModel: string;
  selectedVoice: string;
  alwaysOnTop: boolean;
  enableWakeWord: boolean;
  pushToTalkKey: string;
  theme: "dark" | "darker";
  username: string;
  assistantName: string;
  systemPrompt: string;
  enableWebSearch: boolean;
  voiceRate: number;
  voicePitch: number;
}

const DEFAULT_SETTINGS: Settings = {
  wakeWord: "hey nova",
  openrouterApiKey: "",
  braveApiKey: "",
  selectedModel: "deepseek/deepseek-chat",
  selectedVoice: "",
  alwaysOnTop: true,
  enableWakeWord: true,
  pushToTalkKey: "Space",
  theme: "dark",
  username: "User",
  assistantName: "Nova",
  systemPrompt: "You are Nova, an intelligent Windows voice assistant. You help users control their computer, find information, and complete tasks through natural voice conversation. Be concise, helpful, and friendly.",
  enableWebSearch: true,
  voiceRate: 1.0,
  voicePitch: 1.0,
};

const STORAGE_KEY = "nova-assistant-settings";

export function useSettings() {
  const [settings, setSettingsState] = useState<Settings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    } catch {}
    return DEFAULT_SETTINGS;
  });

  const updateSettings = useCallback((updates: Partial<Settings>) => {
    setSettingsState(prev => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettingsState(DEFAULT_SETTINGS);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { settings, updateSettings, resetSettings };
}
