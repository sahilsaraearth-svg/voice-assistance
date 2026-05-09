# Nova Voice Assistant - Build Task

## Goal
Native Windows AI Voice Assistant desktop app (Electron + React + TypeScript)

## Architecture Plan
- **Electron main**: system tray, global shortcuts, wake word listener (IPC), window management, PowerShell executor
- **React UI**: HUD overlay — waveform, status, transcript preview, settings
- **API routes**: OpenRouter AI, Edge TTS, web search (DuckDuckGo/Brave)
- **Voice pipeline**: Web Speech API (browser) → transcript → AI → TTS response
- **Command system**: structured intent JSON → Electron IPC → native execution

## Key Features to Build
1. Wake word detection ("Hey Nova")
2. Push-to-talk (Space key)
3. Real-time speech transcription (Web Speech API)
4. AI reasoning via OpenRouter (DeepSeek/Llama/Mistral)
5. Edge TTS voice responses
6. Windows app launching via shell commands
7. File search via PowerShell
8. Web research (DuckDuckGo)
9. System tray + background mode
10. Settings storage (localStorage/electron-store)
11. Voice waveform animation
12. Command history + context memory

## Stack
- Web: React 19 + Tailwind CSS 4
- API: Hono + OpenRouter + Edge TTS
- Desktop: Electron with extended IPC

## Files to Create/Modify
### API
- `packages/web/src/api/index.ts` — add AI, TTS, search routes
- `packages/web/src/api/agent/` — OpenRouter gateway

### Desktop
- `packages/desktop/electron/main.ts` — system tray, global shortcuts, shell exec, app launch
- `packages/desktop/electron/preload.ts` — expose all IPC APIs

### Web UI
- `packages/web/src/web/pages/assistant.tsx` — main HUD
- `packages/web/src/web/pages/settings.tsx` — settings page  
- `packages/web/src/web/hooks/use-voice.ts` — voice recognition hook
- `packages/web/src/web/hooks/use-assistant.ts` — AI + TTS hook
- `packages/web/src/web/components/waveform.tsx` — audio visualizer
- `packages/web/src/web/components/transcript.tsx` — live transcript
- `packages/web/src/web/app.tsx` — routing

## Status
- [x] App initialized
- [ ] design.md written
- [ ] API routes built
- [ ] Electron IPC extended
- [ ] React UI built
- [ ] Test build
- [ ] GitHub push + release
