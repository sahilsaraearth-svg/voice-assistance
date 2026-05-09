# Nova Voice Assistant

> Native Windows AI Voice Assistant — talk to your PC like Jarvis.

![Nova](https://img.shields.io/badge/Nova-Voice%20Assistant-00d4ff?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## Features

- **Wake Word Detection** — Say "Hey Nova" to activate
- **Push-to-Talk** — Press `Ctrl+Space` or `Space` anytime
- **Real-time Speech Transcription** — Web Speech API streaming
- **AI Reasoning** — Powered by OpenRouter (DeepSeek, Llama, Mistral, Qwen)
- **Natural Voice Responses** — Browser Web Speech TTS
- **Windows Desktop Control** — Launch apps, open folders, search files
- **Web Research** — DuckDuckGo + Brave Search integration
- **System Tray** — Runs silently in background
- **Custom Wake Word** — Fully configurable
- **Intent Classification** — AI understands natural language commands

## Voice Commands

| Say this... | Nova does... |
|---|---|
| "Hey Nova, open VS Code" | Launches Visual Studio Code |
| "Open my downloads folder" | Opens Downloads in Explorer |
| "Search for React tutorials" | Web search + spoken summary |
| "Take a screenshot" | Captures and saves screenshot |
| "Find the PDF I edited" | Searches your files |
| "Volume up" | Increases system volume |
| "Start work mode" | Opens VS Code + Chrome |

## Quick Start

```bash
# 1. Clone & install
git clone https://github.com/sahilsaraearth-svg/voice-assistance
cd voice-assistance
bun install

# 2. Set API key
echo "OPENROUTER_API_KEY=your_key_here" >> .env

# 3. Run desktop app
bun run dev          # Start server
bun run dev:desktop  # Start Electron

# 4. Build installer
cd packages/desktop
bun run dist
```

## API Keys

| Key | Required | Where to get |
|---|---|---|
| `OPENROUTER_API_KEY` | Yes | [openrouter.ai](https://openrouter.ai) — free tier available |
| `BRAVE_SEARCH_API_KEY` | No | [api.search.brave.com](https://api.search.brave.com) — optional |

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Space` | Push-to-talk |
| `Ctrl+Space` | Push-to-talk (global) |
| `Ctrl+Shift+N` | Show/hide window |
| `Esc` | Stop listening / interrupt speech |

## Architecture

```
nova/
├── packages/
│   ├── web/                    # React UI + Hono API
│   │   └── src/
│   │       ├── api/           # REST endpoints (AI, TTS, Search)
│   │       └── web/           # React HUD interface
│   └── desktop/               # Electron shell
│       └── electron/
│           ├── main.ts        # System tray, IPC, Windows APIs
│           └── preload.ts     # Secure IPC bridge
```

## AI Models (Free)

- **DeepSeek Chat** — Best reasoning, free tier
- **Llama 3.1 8B** — Fast, open source
- **Qwen 2.5 7B** — Multilingual capable
- **Mistral 7B** — Reliable, efficient
- **Gemma 3 12B** — Google's best free model

## License

MIT — Use freely, modify as needed.
