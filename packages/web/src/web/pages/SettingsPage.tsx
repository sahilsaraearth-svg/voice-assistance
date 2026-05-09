import { useState, useEffect } from "react";
import { useSettings } from "../hooks/use-settings";
import { useDesktop } from "../hooks/use-desktop";

interface Model { id: string; name: string; free: boolean; }
interface Voice { id: string; name: string; lang: string; }

export function SettingsPage() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const desktop = useDesktop();
  const [models, setModels] = useState<Model[]>([]);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [saved, setSaved] = useState(false);
  const [sysInfo, setSysInfo] = useState<any>(null);

  useEffect(() => {
    fetch("/api/ai/models").then(r => r.json()).then(d => setModels(d.models ?? []));
    fetch("/api/tts/voices").then(r => r.json()).then(d => setVoices(d.voices ?? []));
    if (desktop) desktop.systemInfo().then(setSysInfo);
  }, [desktop]);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    if (desktop) desktop.setAlwaysOnTop(settings.alwaysOnTop);
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 overflow-y-auto">
      {/* Header */}
      <div
        className="flex items-center gap-3 px-6 py-4 border-b border-white/5 sticky top-0 bg-[#080c14]/95 backdrop-blur z-10"
        style={{ WebkitAppRegion: "drag" } as any}
      >
        <a
          href="/"
          className="text-slate-500 hover:text-slate-300 transition-colors"
          style={{ WebkitAppRegion: "no-drag" } as any}
        >
          ← Back
        </a>
        <h1 className="text-lg font-semibold tracking-widest" style={{ fontFamily: "Orbitron, sans-serif" }}>
          SETTINGS
        </h1>
        {desktop && (
          <div className="ml-auto flex gap-2" style={{ WebkitAppRegion: "no-drag" } as any}>
            <button onClick={() => desktop.minimize()} className="text-slate-600 hover:text-slate-400">─</button>
            <button onClick={() => desktop.close()} className="text-slate-600 hover:text-red-400">✕</button>
          </div>
        )}
      </div>

      <div className="p-6 max-w-xl mx-auto space-y-6">

        {/* API Keys */}
        <Section title="🔑 API Keys">
          <Field label="OpenRouter API Key" hint="Required for AI responses. Get free at openrouter.ai">
            <input
              type="password"
              value={settings.openrouterApiKey}
              onChange={e => updateSettings({ openrouterApiKey: e.target.value })}
              placeholder="sk-or-..."
              className="input"
            />
          </Field>
          <Field label="Brave Search API Key" hint="Optional — enables richer web search">
            <input
              type="password"
              value={settings.braveApiKey}
              onChange={e => updateSettings({ braveApiKey: e.target.value })}
              placeholder="BSA..."
              className="input"
            />
          </Field>
        </Section>

        {/* Voice */}
        <Section title="🎙️ Voice & Wake Word">
          <Field label="Wake Word">
            <input
              type="text"
              value={settings.wakeWord}
              onChange={e => updateSettings({ wakeWord: e.target.value })}
              placeholder="hey nova"
              className="input"
            />
          </Field>
          <Field label="Wake Word Detection">
            <Toggle
              checked={settings.enableWakeWord}
              onChange={v => updateSettings({ enableWakeWord: v })}
              label="Enable wake word listening"
            />
          </Field>
          <Field label="TTS Voice" hint="Used for spoken responses">
            <select
              value={settings.selectedVoice}
              onChange={e => updateSettings({ selectedVoice: e.target.value })}
              className="input"
            >
              <option value="">System Default</option>
              {voices.map(v => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Voice Speed">
            <input
              type="range" min={0.5} max={2} step={0.1}
              value={settings.voiceRate}
              onChange={e => updateSettings({ voiceRate: parseFloat(e.target.value) })}
              className="w-full"
            />
            <span className="text-xs text-slate-500">{settings.voiceRate}x</span>
          </Field>
        </Section>

        {/* AI Model */}
        <Section title="🤖 AI Model">
          <Field label="Language Model">
            <select
              value={settings.selectedModel}
              onChange={e => updateSettings({ selectedModel: e.target.value })}
              className="input"
            >
              {models.map(m => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Web Search">
            <Toggle
              checked={settings.enableWebSearch}
              onChange={v => updateSettings({ enableWebSearch: v })}
              label="Enable web research for queries"
            />
          </Field>
          <Field label="Assistant Name">
            <input
              type="text"
              value={settings.assistantName}
              onChange={e => updateSettings({ assistantName: e.target.value })}
              className="input"
            />
          </Field>
          <Field label="System Prompt">
            <textarea
              value={settings.systemPrompt}
              onChange={e => updateSettings({ systemPrompt: e.target.value })}
              rows={4}
              className="input resize-none"
            />
          </Field>
        </Section>

        {/* Window */}
        <Section title="🪟 Window">
          <Field label="Always on Top">
            <Toggle
              checked={settings.alwaysOnTop}
              onChange={v => updateSettings({ alwaysOnTop: v })}
              label="Keep assistant window on top"
            />
          </Field>
        </Section>

        {/* System Info */}
        {sysInfo && (
          <Section title="💻 System">
            <div className="font-mono text-xs text-slate-500 space-y-1">
              <div>Platform: <span className="text-slate-400">{sysInfo.platform}</span></div>
              <div>User: <span className="text-slate-400">{sysInfo.username}</span></div>
              <div>Home: <span className="text-slate-400">{sysInfo.home}</span></div>
            </div>
          </Section>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handleSave}
            className={`flex-1 py-3 rounded-lg font-semibold transition-all ${
              saved
                ? "bg-emerald-600 text-white"
                : "bg-cyan-600 hover:bg-cyan-500 text-white"
            }`}
          >
            {saved ? "✓ Saved" : "Save Settings"}
          </button>
          <button
            onClick={() => { if (confirm("Reset all settings?")) resetSettings(); }}
            className="px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 transition-all"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4 space-y-4">
      <h2 className="text-sm font-semibold text-slate-300">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-slate-400 font-medium">{label}</label>
      {children}
      {hint && <p className="text-xs text-slate-600">{hint}</p>}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <div
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors ${checked ? "bg-cyan-600" : "bg-slate-700"}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} />
      </div>
      <span className="text-sm text-slate-400">{label}</span>
    </label>
  );
}
