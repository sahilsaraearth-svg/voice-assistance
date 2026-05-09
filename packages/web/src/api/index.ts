import { Hono } from 'hono';
import { cors } from "hono/cors";

const app = new Hono()
  .basePath('api')
  .use(cors({ origin: (origin) => origin ?? "*", credentials: true }))

  // Health
  .get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }, 200))
  .get('/health', (c) => c.json({ status: 'ok' }, 200))

  // ── AI Chat via OpenRouter ──────────────────────────────────────────────────
  .post('/ai/chat', async (c) => {
    const { messages, model = 'deepseek/deepseek-chat', stream = false } = await c.req.json();
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) return c.json({ error: 'OPENROUTER_API_KEY not set' }, 500);

    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://nova-assistant.app',
        'X-Title': 'Nova Voice Assistant',
      },
      body: JSON.stringify({ model, messages, stream: false }),
    });

    if (!res.ok) {
      const err = await res.text();
      return c.json({ error: err }, 500);
    }

    const data = await res.json() as any;
    const reply = data.choices?.[0]?.message?.content ?? '';
    return c.json({ reply, model: data.model }, 200);
  })

  // ── Web Search via DuckDuckGo ───────────────────────────────────────────────
  .post('/search/web', async (c) => {
    const { query } = await c.req.json();
    if (!query) return c.json({ error: 'query required' }, 400);

    try {
      // DuckDuckGo instant answer API
      const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
      const res = await fetch(url, { headers: { 'User-Agent': 'Nova-Assistant/1.0' } });
      const data = await res.json() as any;

      const results: any[] = [];

      if (data.AbstractText) {
        results.push({ title: data.Heading, snippet: data.AbstractText, url: data.AbstractURL });
      }

      if (data.RelatedTopics) {
        for (const t of data.RelatedTopics.slice(0, 5)) {
          if (t.Text) results.push({ title: t.Text.split(' - ')[0], snippet: t.Text, url: t.FirstURL });
        }
      }

      return c.json({ results, query }, 200);
    } catch (e: any) {
      return c.json({ error: e.message, results: [] }, 500);
    }
  })

  // ── Brave Search (if API key provided) ─────────────────────────────────────
  .post('/search/brave', async (c) => {
    const { query } = await c.req.json();
    const apiKey = process.env.BRAVE_SEARCH_API_KEY;
    if (!apiKey) return c.json({ error: 'BRAVE_SEARCH_API_KEY not set' }, 500);

    const res = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=5`, {
      headers: { 'Accept': 'application/json', 'X-Subscription-Token': apiKey },
    });
    const data = await res.json() as any;
    const results = (data.web?.results ?? []).map((r: any) => ({
      title: r.title,
      snippet: r.description,
      url: r.url,
    }));
    return c.json({ results, query }, 200);
  })

  // ── Edge TTS via Microsoft ──────────────────────────────────────────────────
  .post('/tts/speak', async (c) => {
    const { text, voice = 'en-US-AriaNeural', rate = '+0%', pitch = '+0Hz' } = await c.req.json();
    if (!text) return c.json({ error: 'text required' }, 400);

    try {
      // Use edge-tts compatible endpoint
      const ssml = `<speak version='1.0' xml:lang='en-US'>
        <voice name='${voice}'>
          <prosody rate='${rate}' pitch='${pitch}'>${text.replace(/[<>&]/g, (c: string) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c] ?? c))}</prosody>
        </voice>
      </speak>`;

      // Microsoft Edge TTS uses websocket but we can approximate via Speech Synthesis API on client
      // Server just returns SSML for client-side Edge TTS
      return c.json({ ssml, text, voice }, 200);
    } catch (e: any) {
      return c.json({ error: e.message }, 500);
    }
  })

  // ── Available TTS Voices ────────────────────────────────────────────────────
  .get('/tts/voices', (c) => {
    const voices = [
      { id: 'en-US-AriaNeural', name: 'Aria (Female)', lang: 'en-US' },
      { id: 'en-US-GuyNeural', name: 'Guy (Male)', lang: 'en-US' },
      { id: 'en-US-JennyNeural', name: 'Jenny (Female)', lang: 'en-US' },
      { id: 'en-GB-SoniaNeural', name: 'Sonia UK (Female)', lang: 'en-GB' },
      { id: 'en-GB-RyanNeural', name: 'Ryan UK (Male)', lang: 'en-GB' },
      { id: 'en-AU-NatashaNeural', name: 'Natasha AU (Female)', lang: 'en-AU' },
    ];
    return c.json({ voices }, 200);
  })

  // ── AI Models list ──────────────────────────────────────────────────────────
  .get('/ai/models', (c) => {
    const models = [
      { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat (Free)', free: true },
      { id: 'meta-llama/llama-3.1-8b-instruct:free', name: 'Llama 3.1 8B (Free)', free: true },
      { id: 'qwen/qwen-2.5-7b-instruct:free', name: 'Qwen 2.5 7B (Free)', free: true },
      { id: 'mistralai/mistral-7b-instruct:free', name: 'Mistral 7B (Free)', free: true },
      { id: 'google/gemma-3-12b-it:free', name: 'Gemma 3 12B (Free)', free: true },
      { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', free: false },
      { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku', free: false },
    ];
    return c.json({ models }, 200);
  })

  // ── Intent Classification ───────────────────────────────────────────────────
  .post('/ai/classify', async (c) => {
    const { utterance } = await c.req.json();
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) return c.json({ error: 'OPENROUTER_API_KEY not set' }, 500);

    const systemPrompt = `You are an intent classifier for a Windows voice assistant. 
Analyze the user's speech and return a JSON object with the intent.

Intent categories:
- open_application: user wants to open/launch an app (target: app name)
- open_folder: user wants to open a folder (target: folder name or path)
- search_files: user wants to find files (query: search term, type: file type if specified)
- web_search: user wants to search the internet (query: search term)
- system_action: volume, brightness, screenshot, shutdown, restart (action: specific action)
- media_control: play, pause, next, volume for media (action: play/pause/next/volume, value: if applicable)
- weather: user wants weather info (location: if specified)
- general_conversation: general chat, questions, calculations
- workflow: start a preset workflow (name: workflow name)
- unknown: cannot classify

Respond ONLY with valid JSON like:
{"intent": "open_application", "target": "Visual Studio Code", "confidence": 0.95}
{"intent": "web_search", "query": "latest AI news", "confidence": 0.9}
{"intent": "system_action", "action": "screenshot", "confidence": 0.98}`;

    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'deepseek/deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: utterance },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    const data = await res.json() as any;
    try {
      const intent = JSON.parse(data.choices[0].message.content);
      return c.json({ intent, utterance }, 200);
    } catch {
      return c.json({ intent: { intent: 'general_conversation', confidence: 0.5 }, utterance }, 200);
    }
  });

export type AppType = typeof app;
export default app;
