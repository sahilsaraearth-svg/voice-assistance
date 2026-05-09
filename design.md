# Nova Voice Assistant — Design Direction

## Brand
- **Name:** Nova
- **Persona:** Futuristic, minimal, intelligent. Like Jarvis — clean dark HUD.

## Color Palette
- Background: `#080c14` (deep navy-black)
- Surface: `#0d1520` (dark card)  
- Border: `#1a2840` (subtle)
- Primary: `#00d4ff` (electric cyan — active/listening state)
- Secondary: `#7c3aed` (deep violet — AI thinking)
- Accent: `#10b981` (emerald — success/ready)
- Danger: `#ef4444` (red — error)
- Text: `#e2e8f0` (light gray)
- Muted: `#64748b` (slate)

## Typography
- **Display:** "Orbitron" (Google Fonts) — for title, status labels
- **Body:** "Inter" — for transcript, settings, readable text
- **Mono:** "JetBrains Mono" — for commands, code

## Layout
- Compact HUD overlay: 480px wide, centered
- Dark glassmorphism panels: `backdrop-blur`, semi-transparent
- Status ring around microphone button
- Waveform bars animated below mic
- Minimal — no chat bubbles, no message list

## Motion
- Pulse animation on listening state (cyan ring)
- Waveform bars bounce on audio input
- Fade-in for transcript text
- Slide-up for command results
- Breathing glow on idle

## States
- **Idle:** Dim pulse, "Say 'Hey Nova' or press Space"
- **Listening:** Bright cyan ring pulse + waveform active
- **Thinking:** Violet glow, spinner
- **Speaking:** Green glow, TTS waveform
- **Error:** Red flash

## Anti-patterns to avoid
- No chat bubble UI
- No white backgrounds  
- No rounded card grids
- No purple gradient on white
