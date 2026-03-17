import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SendHorizontal, StopCircle, Ban } from "lucide-react";
import { cn } from "@/lib/utils";
import { DAILY_PROMPT_LIMIT } from "@shared/schema";
import { VoiceButton } from "@/components/VoiceButton";

interface MessageInputProps {
  onSend: (message: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  isStreaming?: boolean;
  limitReached?: boolean;
  conversationId?: number;
}

export function MessageInput({ onSend, onStop, disabled, isStreaming, limitReached, conversationId }: MessageInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);

  const handleSubmit = () => {
    if (!message.trim() || disabled) return;
    onSend(message);
    setMessage("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (limitReached) {
    return (
      <div
        className="flex items-center gap-3 p-4 mx-4 mb-4 rounded-xl bg-destructive/8 border border-destructive/20"
        data-testid="limit-reached-banner"
      >
        <div className="flex items-center justify-center w-9 h-9 rounded-full bg-destructive/12 shrink-0">
          <Ban className="w-4 h-4 text-destructive" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-destructive">Daily limit reached</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            You've used all {DAILY_PROMPT_LIMIT} prompts for today. Your limit resets at midnight.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 pt-2">
      <div className={cn(
        "relative flex items-end gap-2 rounded-2xl border bg-secondary/20 backdrop-blur-sm transition-all duration-200",
        message.trim()
          ? "border-primary/40 shadow-lg shadow-primary/10"
          : "border-border/60 hover:border-border"
      )}>
        {/* Voice button on the left */}
        {conversationId && (
          <div className="pl-2 pb-2.5 pt-2.5 shrink-0">
            <VoiceButton
              conversationId={conversationId}
              disabled={disabled || isStreaming}
            />
          </div>
        )}

        <Textarea
          ref={textareaRef}
          data-testid="input-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={conversationId ? "Type a message or use the mic…" : "Type a message…"}
          disabled={disabled || isStreaming}
          rows={1}
          className="min-h-[52px] max-h-[180px] flex-1 resize-none border-0 bg-transparent px-2 py-3.5 pr-14 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/50"
        />

        {/* Send / Stop button on the right */}
        <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
          {isStreaming ? (
            <Button
              data-testid="button-stop"
              size="icon"
              variant="destructive"
              className="h-8 w-8 rounded-xl shadow-md hover:scale-105 transition-all duration-150"
              onClick={onStop}
            >
              <StopCircle className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              data-testid="button-send"
              size="icon"
              className={cn(
                "h-8 w-8 rounded-xl transition-all duration-150",
                message.trim()
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/25 hover:brightness-110 hover:scale-105"
                  : "bg-secondary/50 text-muted-foreground/50 cursor-not-allowed"
              )}
              disabled={!message.trim() || disabled}
              onClick={handleSubmit}
            >
              <SendHorizontal className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground/40 text-center mt-2">
        Press <kbd className="font-mono">Enter</kbd> to send · <kbd className="font-mono">Shift+Enter</kbd> for new line
      </p>
    </div>
  );
}
