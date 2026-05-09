interface TranscriptDisplayProps {
  transcript: string;
  interimTranscript: string;
  lastReply?: string;
  lastAction?: string;
}

export function TranscriptDisplay({
  transcript,
  interimTranscript,
  lastReply,
  lastAction,
}: TranscriptDisplayProps) {
  const displayText = transcript || interimTranscript;

  return (
    <div className="space-y-2 min-h-[80px]">
      {/* User transcript */}
      {displayText && (
        <div className="rounded-lg px-4 py-2 bg-white/5 border border-white/10">
          <div className="text-xs text-slate-500 mb-1 font-mono uppercase tracking-wider">You</div>
          <p className="text-sm text-slate-200 leading-relaxed">
            {transcript}
            {interimTranscript && (
              <span className="text-slate-500 italic"> {interimTranscript}</span>
            )}
          </p>
        </div>
      )}

      {/* Action indicator */}
      {lastAction && (
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-violet-900/20 border border-violet-800/30">
          <span className="text-violet-400 text-xs">⚡</span>
          <span className="text-violet-300 text-xs font-mono">{lastAction}</span>
        </div>
      )}

      {/* Assistant reply */}
      {lastReply && (
        <div className="rounded-lg px-4 py-2 bg-cyan-950/30 border border-cyan-800/30">
          <div className="text-xs text-cyan-600 mb-1 font-mono uppercase tracking-wider">Nova</div>
          <p className="text-sm text-slate-200 leading-relaxed">{lastReply}</p>
        </div>
      )}
    </div>
  );
}
