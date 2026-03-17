import { Mic, MicOff, Loader2, Volume2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useVoiceChat, type VoiceState } from "@/hooks/use-voice-chat";

interface VoiceButtonProps {
  conversationId: number;
  disabled?: boolean;
}

const STATE_CONFIG: Record<VoiceState, { label: string; color: string; icon: React.ReactNode; pulse: boolean }> = {
  idle: {
    label: "Hold to talk",
    color: "text-muted-foreground hover:text-foreground hover:bg-secondary",
    icon: <Mic className="h-4 w-4" />,
    pulse: false,
  },
  recording: {
    label: "Tap to send",
    color: "text-red-400 bg-red-500/10 hover:bg-red-500/20",
    icon: <Mic className="h-4 w-4" />,
    pulse: true,
  },
  processing: {
    label: "Thinking...",
    color: "text-primary bg-primary/10",
    icon: <Loader2 className="h-4 w-4 animate-spin" />,
    pulse: false,
  },
  playing: {
    label: "Speaking...",
    color: "text-green-400 bg-green-500/10",
    icon: <Volume2 className="h-4 w-4" />,
    pulse: true,
  },
  error: {
    label: "Try again",
    color: "text-muted-foreground hover:text-foreground hover:bg-secondary",
    icon: <Mic className="h-4 w-4" />,
    pulse: false,
  },
};

export function VoiceButton({ conversationId, disabled }: VoiceButtonProps) {
  const { voiceState, toggle, cancel } = useVoiceChat({ conversationId });
  const config = STATE_CONFIG[voiceState];
  const isActive = voiceState === "recording" || voiceState === "processing" || voiceState === "playing";
  const canInteract = !disabled && voiceState !== "processing" && voiceState !== "playing";

  return (
    <div className="flex items-center gap-1">
      {isActive && voiceState !== "processing" && voiceState !== "playing" && (
        <button
          onClick={cancel}
          className="flex items-center justify-center h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all duration-150"
          title="Cancel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      <button
        data-testid="button-voice"
        onClick={canInteract ? toggle : undefined}
        disabled={disabled || voiceState === "processing" || voiceState === "playing"}
        title={config.label}
        className={cn(
          "relative flex items-center justify-center h-8 w-8 rounded-xl transition-all duration-150",
          config.color,
          (disabled || voiceState === "processing" || voiceState === "playing") && "cursor-not-allowed opacity-70"
        )}
      >
        {/* Pulse ring for recording / playing */}
        {config.pulse && (
          <>
            <span className="absolute inset-0 rounded-xl animate-ping opacity-30 bg-current" />
            <span className="absolute inset-0 rounded-xl opacity-20 bg-current" />
          </>
        )}
        <span className="relative">{config.icon}</span>
      </button>
    </div>
  );
}
