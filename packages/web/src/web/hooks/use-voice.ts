import { useState, useRef, useCallback, useEffect } from "react";

export type VoiceState = "idle" | "listening" | "processing" | "speaking" | "error";

interface UseVoiceOptions {
  onTranscript?: (text: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
  wakeWord?: string;
  continuous?: boolean;
}

export function useVoice({
  onTranscript,
  onError,
  wakeWord = "hey nova",
  continuous = false,
}: UseVoiceOptions = {}) {
  const [state, setState] = useState<VoiceState>("idle");
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number>(0);
  const isListeningRef = useRef(false);

  // Audio level analyzer
  const startAudioAnalysis = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      audioContextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const tick = () => {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setAudioLevel(Math.min(100, avg * 2));
        if (isListeningRef.current) {
          animFrameRef.current = requestAnimationFrame(tick);
        }
      };
      tick();
    } catch {
      // Mic access denied
    }
  }, []);

  const stopAudioAnalysis = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    audioContextRef.current?.close();
    setAudioLevel(0);
  }, []);

  // Speech Recognition
  const startListening = useCallback(async () => {
    if (isListeningRef.current) return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      onError?.("Speech recognition not supported in this browser.");
      setState("error");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      isListeningRef.current = true;
      setState("listening");
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          final += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }

      if (interim) {
        setInterimTranscript(interim);
        onTranscript?.(interim, false);
      }

      if (final) {
        setTranscript(prev => prev + " " + final);
        setInterimTranscript("");
        onTranscript?.(final.trim(), true);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error !== "aborted" && event.error !== "no-speech") {
        onError?.(event.error);
        setState("error");
      }
    };

    recognition.onend = () => {
      if (continuous && isListeningRef.current) {
        // Restart for continuous mode
        setTimeout(() => recognition.start(), 300);
      } else {
        isListeningRef.current = false;
        setState("idle");
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    await startAudioAnalysis();
  }, [continuous, onTranscript, onError, startAudioAnalysis]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    recognitionRef.current?.stop();
    recognitionRef.current?.abort();
    stopAudioAnalysis();
    setState("idle");
    setInterimTranscript("");
  }, [stopAudioAnalysis]);

  const clearTranscript = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
  }, []);

  // Wake word detection — scans interim/final transcripts
  const checkWakeWord = useCallback((text: string): boolean => {
    return text.toLowerCase().includes(wakeWord.toLowerCase());
  }, [wakeWord]);

  // Speak text using Web Speech API TTS
  const speak = useCallback((text: string, voiceURI?: string): Promise<void> => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis) { resolve(); return; }
      window.speechSynthesis.cancel();
      setState("speaking");
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;

      if (voiceURI) {
        const voices = window.speechSynthesis.getVoices();
        const voice = voices.find(v => v.voiceURI === voiceURI);
        if (voice) utterance.voice = voice;
      } else {
        // Default: pick a natural English voice
        const voices = window.speechSynthesis.getVoices();
        const preferred = voices.find(v => v.lang === "en-US" && v.name.includes("Google")) ??
          voices.find(v => v.lang === "en-US") ?? voices[0];
        if (preferred) utterance.voice = preferred;
      }

      utterance.onend = () => { setState("idle"); resolve(); };
      utterance.onerror = () => { setState("idle"); resolve(); };
      window.speechSynthesis.speak(utterance);
    });
  }, []);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setState("idle");
  }, []);

  const getVoices = useCallback(() => {
    return window.speechSynthesis?.getVoices() ?? [];
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    state,
    setState,
    transcript,
    interimTranscript,
    audioLevel,
    startListening,
    stopListening,
    clearTranscript,
    checkWakeWord,
    speak,
    stopSpeaking,
    getVoices,
    isListening: state === "listening",
    isSpeaking: state === "speaking",
    isProcessing: state === "processing",
  };
}
