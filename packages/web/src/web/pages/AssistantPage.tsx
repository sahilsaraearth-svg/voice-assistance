import { useEffect, useRef, useState, useCallback } from "react";
import { useVoice } from "../hooks/use-voice";
import { useAssistant } from "../hooks/use-assistant";
import { useSettings } from "../hooks/use-settings";
import { useDesktop } from "../hooks/use-desktop";
import { Waveform } from "../components/Waveform";
import { StatusRing } from "../components/StatusRing";
import { TranscriptDisplay } from "../components/TranscriptDisplay";

export function AssistantPage() {
  const { settings } = useSettings();
  const desktop = useDesktop();
  const [wakeWordActive, setWakeWordActive] = useState(false);
  const [pushToTalk, setPushToTalk] = useState(false);
  const pendingUtteranceRef = useRef("");
  const lastReplyRef = useRef("");
  const [lastReply, setLastReply] = useState("");

  const voice = useVoice({
    wakeWord: settings.wakeWord,
    continuous: settings.enableWakeWord,
    onTranscript: (text, isFinal) => {
      // Wake word detection
      if (settings.enableWakeWord && !wakeWordActive) {
        if (voice.checkWakeWord(text)) {
          setWakeWordActive(true);
          voice.clearTranscript();
          voice.speak("Yes, I'm listening.");
          return;
        }
      }

      if (wakeWordActive || !settings.enableWakeWord) {
        pendingUtteranceRef.current = text;
        if (isFinal && text.trim().length > 2) {
          const utterance = text.trim();
          voice.clearTranscript();
          setWakeWordActive(false);
          assistant.processUtterance(utterance);
        }
      }
    },
    onError: (err) => {
      console.error("Voice error:", err);
    },
  });

  const assistant = useAssistant({
    model: settings.selectedModel,
    systemPrompt: settings.systemPrompt,
    enableWebSearch: settings.enableWebSearch,
    onSpeak: async (text) => {
      lastReplyRef.current = text;
      setLastReply(text);
      await voice.speak(text, settings.selectedVoice);
    },
    onStateChange: (state) => {
      if (state === "processing") voice.setState("processing");
      else if (state === "speaking") voice.setState("speaking");
      else if (state === "idle") voice.setState("idle");
    },
  });

  // Desktop event listeners
  useEffect(() => {
    if (!desktop) return;
    const cleanups: (() => void)[] = [];

    cleanups.push(desktop.onPushToTalk(() => {
      if (voice.isListening) {
        voice.stopListening();
      } else {
        voice.startListening();
      }
    }));

    cleanups.push(desktop.onStartListening(() => {
      voice.startListening();
    }));

    cleanups.push(desktop.onNavigate((route) => {
      // Handle navigation from tray
    }));

    return () => cleanups.forEach(fn => fn());
  }, [desktop, voice]);

  // Keyboard shortcut: Space = push-to-talk (when not focused on input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        if (!voice.isListening && !voice.isProcessing) {
          setPushToTalk(true);
          voice.startListening();
        }
      }
      if (e.code === "Escape") {
        voice.stopListening();
        voice.stopSpeaking();
        setPushToTalk(false);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" && pushToTalk) {
        setPushToTalk(false);
        // Let current utterance finish processing
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [voice, pushToTalk]);

  // Sync listening state with Electron tray
  useEffect(() => {
    desktop?.setListening(voice.isListening);
  }, [voice.isListening, desktop]);

  const handleMicClick = useCallback(() => {
    if (voice.isListening) {
      voice.stopListening();
      setWakeWordActive(false);
    } else if (voice.isSpeaking) {
      voice.stopSpeaking();
    } else {
      voice.startListening();
    }
  }, [voice]);

  const stateLabels: Record<string, string> = {
    idle: settings.enableWakeWord ? `Say "${settings.wakeWord}" or press Space` : "Press mic or Space to speak",
    listening: wakeWordActive ? "Listening... speak your command" : `Waiting for "${settings.wakeWord}"`,
    processing: "Thinking...",
    speaking: "Speaking — press Esc to interrupt",
    error: "Microphone error — check permissions",
  };

  const lastMsg = assistant.messages.filter(m => m.role === "assistant").at(-1);

  return (
    <div className="flex flex-col h-full min-h-screen bg-[#080c14] text-slate-100 select-none overflow-hidden">
      {/* Title bar / drag region */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b border-white/5"
        style={{ WebkitAppRegion: "drag" } as any}
      >
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(0,212,255,0.8)]" />
          <span className="text-sm font-semibold tracking-wide text-slate-300" style={{ fontFamily: "Orbitron, sans-serif" }}>
            NOVA
          </span>
          <span className="text-xs text-slate-600">v1.0.0</span>
        </div>
        <div className="flex items-center gap-3" style={{ WebkitAppRegion: "no-drag" } as any}>
          <span className={`text-xs px-2 py-0.5 rounded-full border ${
            voice.isListening
              ? "text-cyan-400 border-cyan-800 bg-cyan-950/40"
              : "text-slate-600 border-slate-800"
          }`}>
            {voice.isListening ? "● LIVE" : "○ OFF"}
          </span>
          {desktop && (
            <button
              onClick={() => desktop.hideWindow()}
              className="text-slate-600 hover:text-slate-400 text-sm transition-colors"
              title="Hide to tray"
            >
              ─
            </button>
          )}
          {desktop && (
            <button
              onClick={() => desktop.minimize()}
              className="text-slate-600 hover:text-slate-400 text-sm transition-colors"
            >
              ◻
            </button>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-between p-6 gap-4">

        {/* Status text */}
        <div className="text-center">
          <h1
            className="text-2xl font-bold text-slate-100 mb-1 tracking-widest"
            style={{ fontFamily: "Orbitron, sans-serif" }}
          >
            {settings.assistantName}
          </h1>
          <p className="text-xs text-slate-500">AI Voice Assistant</p>
        </div>

        {/* Central mic ring */}
        <div className="flex flex-col items-center gap-4">
          <StatusRing
            state={voice.state}
            onClick={handleMicClick}
            size={100}
          />
          <p className="text-xs text-slate-500 text-center max-w-[280px] leading-relaxed">
            {stateLabels[voice.state] ?? stateLabels.idle}
          </p>
        </div>

        {/* Waveform */}
        <div className="w-full max-w-[380px] h-16">
          <Waveform audioLevel={voice.audioLevel} state={voice.state} bars={24} />
        </div>

        {/* Transcript + reply */}
        <div className="w-full max-w-[420px]">
          <TranscriptDisplay
            transcript={voice.transcript}
            interimTranscript={voice.interimTranscript}
            lastReply={lastReply}
            lastAction={assistant.lastAction}
          />
        </div>

        {/* Quick action buttons */}
        <div className="grid grid-cols-4 gap-2 w-full max-w-[420px]">
          {[
            { label: "Open App", cmd: "Open VS Code", icon: "📱" },
            { label: "Search", cmd: "Search for latest AI news", icon: "🔍" },
            { label: "Files", cmd: "Find recent documents", icon: "📁" },
            { label: "Screenshot", cmd: "Take a screenshot", icon: "📸" },
          ].map(({ label, cmd, icon }) => (
            <button
              key={label}
              onClick={() => assistant.processUtterance(cmd)}
              disabled={assistant.isProcessing || voice.isListening}
              className="flex flex-col items-center gap-1 p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all text-xs text-slate-400 disabled:opacity-40"
            >
              <span>{icon}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="flex items-center justify-between w-full max-w-[420px] text-xs text-slate-600">
          <span>Model: <span className="text-slate-500">{settings.selectedModel.split("/").pop()}</span></span>
          <a
            href="/settings"
            className="text-cyan-700 hover:text-cyan-500 transition-colors"
            onClick={e => {
              if (desktop) {
                e.preventDefault();
                // Navigate via router
                window.location.hash = "#/settings";
              }
            }}
          >
            ⚙ Settings
          </a>
        </div>
      </div>

      {/* Wake word indicator */}
      {wakeWordActive && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 bg-cyan-500/20 border border-cyan-500/50 rounded-full px-4 py-1 text-xs text-cyan-300 font-mono animate-pulse">
          Wake word detected — listening
        </div>
      )}
    </div>
  );
}
