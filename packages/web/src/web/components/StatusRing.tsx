import type { VoiceState } from "../hooks/use-voice";

interface StatusRingProps {
  state: VoiceState;
  onClick: () => void;
  size?: number;
}

const stateConfig: Record<VoiceState, { color: string; ring: string; label: string; icon: string }> = {
  idle: {
    color: "text-slate-400",
    ring: "border-slate-700 shadow-[0_0_20px_rgba(0,0,0,0.5)]",
    label: "Idle",
    icon: "🎤",
  },
  listening: {
    color: "text-cyan-400",
    ring: "border-cyan-400 shadow-[0_0_30px_rgba(0,212,255,0.4)] animate-pulse",
    label: "Listening...",
    icon: "🎙️",
  },
  processing: {
    color: "text-violet-400",
    ring: "border-violet-500 shadow-[0_0_30px_rgba(124,58,237,0.5)]",
    label: "Thinking...",
    icon: "⚡",
  },
  speaking: {
    color: "text-emerald-400",
    ring: "border-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.4)]",
    label: "Speaking",
    icon: "🔊",
  },
  error: {
    color: "text-red-400",
    ring: "border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.4)]",
    label: "Error",
    icon: "⚠️",
  },
};

export function StatusRing({ state, onClick, size = 80 }: StatusRingProps) {
  const cfg = stateConfig[state];

  return (
    <button
      onClick={onClick}
      className={`relative rounded-full border-4 flex items-center justify-center cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95 ${cfg.ring}`}
      style={{ width: size, height: size }}
      title={cfg.label}
    >
      {/* Outer glow ring for listening */}
      {state === "listening" && (
        <span className="absolute inset-0 rounded-full border-2 border-cyan-400/30 animate-ping" />
      )}
      {/* Processing spinner */}
      {state === "processing" && (
        <span className="absolute inset-1 rounded-full border-2 border-transparent border-t-violet-400 animate-spin" />
      )}
      <span className="text-3xl" style={{ fontSize: size * 0.4 }}>{cfg.icon}</span>
    </button>
  );
}
