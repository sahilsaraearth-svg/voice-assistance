import { useState, useCallback, useRef } from "react";
import { useDesktop } from "./use-desktop";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  intent?: IntentResult;
  actionResult?: string;
}

export interface IntentResult {
  intent: string;
  target?: string;
  query?: string;
  action?: string;
  name?: string;
  value?: number;
  confidence: number;
}

interface AssistantConfig {
  model: string;
  systemPrompt: string;
  enableWebSearch: boolean;
  onSpeak?: (text: string) => Promise<void>;
  onStateChange?: (state: string) => void;
}

export function useAssistant(config: AssistantConfig) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastAction, setLastAction] = useState<string>("");
  const contextRef = useRef<Message[]>([]);
  const desktop = useDesktop();

  const addMessage = useCallback((msg: Omit<Message, "id" | "timestamp">) => {
    const full: Message = {
      ...msg,
      id: Math.random().toString(36).slice(2),
      timestamp: Date.now(),
    };
    setMessages(prev => {
      const updated = [...prev.slice(-20), full]; // keep last 20
      contextRef.current = updated;
      return updated;
    });
    return full;
  }, []);

  // Classify intent via API
  const classifyIntent = useCallback(async (utterance: string): Promise<IntentResult> => {
    try {
      const res = await fetch("/api/ai/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ utterance }),
      });
      const data = await res.json();
      return data.intent ?? { intent: "general_conversation", confidence: 0.5 };
    } catch {
      return { intent: "general_conversation", confidence: 0.5 };
    }
  }, []);

  // Execute intent via Electron IPC
  const executeIntent = useCallback(async (intent: IntentResult): Promise<string> => {
    if (!desktop) {
      return "Desktop integration not available in browser mode.";
    }

    switch (intent.intent) {
      case "open_application": {
        const result = await desktop.launchApp(intent.target ?? "");
        return result.success
          ? `Opening ${intent.target}...`
          : `I couldn't find ${intent.target}. ${result.message}`;
      }

      case "open_folder": {
        const result = await desktop.openFolder(intent.target ?? "Downloads");
        return result.success
          ? `Opening ${intent.target ?? "folder"}...`
          : `Couldn't open that folder. ${result.error}`;
      }

      case "search_files": {
        const result = await desktop.searchFiles(intent.query ?? "", intent.action);
        if (result.success && result.files.length > 0) {
          const list = result.files.slice(0, 5).map(f => f.split(/[\\/]/).pop()).join(", ");
          return `Found ${result.files.length} file(s): ${list}`;
        }
        return `No files found matching "${intent.query}".`;
      }

      case "system_action": {
        if (intent.action === "screenshot") {
          const result = await desktop.screenshot();
          return result.success
            ? `Screenshot saved to ${result.path?.split(/[\\/]/).pop()}`
            : "Screenshot failed.";
        }
        if (intent.action === "volume_up") {
          await desktop.volume("up");
          return "Volume increased.";
        }
        if (intent.action === "volume_down") {
          await desktop.volume("down");
          return "Volume decreased.";
        }
        if (intent.action === "mute") {
          await desktop.volume("mute");
          return "Audio muted.";
        }
        return "System action executed.";
      }

      case "web_search": {
        try {
          const res = await fetch("/api/search/web", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: intent.query }),
          });
          const data = await res.json();
          if (data.results?.length > 0) {
            const top = data.results[0];
            return `Here's what I found: ${top.snippet ?? top.title}`;
          }
          return "No search results found.";
        } catch {
          return "Search failed. Please check your connection.";
        }
      }

      case "workflow": {
        // Predefined workflows
        if (intent.name?.toLowerCase().includes("work") || intent.name?.toLowerCase().includes("coding")) {
          await desktop.launchApp("code");
          await new Promise(r => setTimeout(r, 500));
          await desktop.launchApp("chrome");
          return "Work mode started — VS Code and Chrome are opening.";
        }
        return `Workflow "${intent.name}" triggered.`;
      }

      default:
        return "";
    }
  }, [desktop]);

  // Main process: voice input → intent → action → AI response
  const processUtterance = useCallback(async (utterance: string) => {
    if (!utterance.trim()) return;
    setIsProcessing(true);
    config.onStateChange?.("processing");

    addMessage({ role: "user", content: utterance });

    let assistantReply = "";
    let intentResult: IntentResult | undefined;
    let actionResult = "";

    try {
      // 1. Classify intent
      intentResult = await classifyIntent(utterance);
      setLastAction(`Intent: ${intentResult.intent}`);

      // 2. Execute desktop action if applicable
      const desktopIntents = ["open_application", "open_folder", "search_files", "system_action", "workflow"];
      if (desktopIntents.includes(intentResult.intent)) {
        actionResult = await executeIntent(intentResult);
        setLastAction(actionResult);
      }

      // 3. Web search if needed
      let searchContext = "";
      if (intentResult.intent === "web_search") {
        actionResult = await executeIntent(intentResult);
        searchContext = actionResult;
      }

      // 4. AI response
      const systemContent = `${config.systemPrompt}

Current context:
- Platform: ${desktop ? "Windows Desktop" : "Browser"}
- User name: User
${actionResult ? `- Action performed: ${actionResult}` : ""}
${searchContext ? `- Web search result: ${searchContext}` : ""}

Respond conversationally in 1-3 sentences. Be natural, helpful, and concise. No markdown formatting.`;

      const contextMessages = contextRef.current.slice(-6).map(m => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: "system", content: systemContent },
            ...contextMessages,
            { role: "user", content: utterance },
          ],
        }),
      });

      const data = await res.json();
      assistantReply = data.reply ?? "I'm sorry, I couldn't process that.";

    } catch (e: any) {
      assistantReply = "I encountered an error. Please try again.";
    }

    const msg = addMessage({
      role: "assistant",
      content: assistantReply,
      intent: intentResult,
      actionResult,
    });

    setIsProcessing(false);
    config.onStateChange?.("speaking");

    // Speak the reply
    await config.onSpeak?.(assistantReply);
    config.onStateChange?.("idle");

    return msg;
  }, [config, addMessage, classifyIntent, executeIntent, desktop]);

  const clearHistory = useCallback(() => {
    setMessages([]);
    contextRef.current = [];
  }, []);

  return {
    messages,
    isProcessing,
    lastAction,
    processUtterance,
    clearHistory,
    addMessage,
  };
}
