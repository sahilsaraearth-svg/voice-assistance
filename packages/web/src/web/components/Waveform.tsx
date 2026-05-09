import { useEffect, useRef } from "react";
import type { VoiceState } from "../hooks/use-voice";

interface WaveformProps {
  audioLevel: number;
  state: VoiceState;
  bars?: number;
}

export function Waveform({ audioLevel, state, bars = 20 }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      timeRef.current += 0.05;
      const t = timeRef.current;
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const isActive = state === "listening" || state === "speaking";
      const baseHeight = isActive ? Math.max(0.15, audioLevel / 100) : 0.05;

      const colors: Record<VoiceState, string> = {
        listening: "#00d4ff",
        speaking: "#10b981",
        processing: "#7c3aed",
        idle: "#1e3a5f",
        error: "#ef4444",
      };
      const color = colors[state] ?? "#1e3a5f";

      const barW = (W / bars) * 0.6;
      const gap = (W / bars) * 0.4;

      for (let i = 0; i < bars; i++) {
        const x = i * (barW + gap) + gap / 2;
        const wave = isActive
          ? Math.sin(t * 3 + i * 0.5) * 0.4 + Math.sin(t * 5 + i * 0.3) * 0.2
          : Math.sin(t * 0.5 + i * 0.3) * 0.05;
        const h = Math.max(3, (baseHeight + wave) * H * 0.85);

        // Gradient per bar
        const grad = ctx.createLinearGradient(0, H / 2 - h / 2, 0, H / 2 + h / 2);
        grad.addColorStop(0, color + "44");
        grad.addColorStop(0.5, color);
        grad.addColorStop(1, color + "44");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, H / 2 - h / 2, barW, h, barW / 2);
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [audioLevel, state, bars]);

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={60}
      className="w-full"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
