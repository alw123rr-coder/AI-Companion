import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SendHorizontal, StopCircle, Ban } from "lucide-react";
import { cn } from "@/lib/utils";
import { DAILY_PROMPT_LIMIT } from "@shared/schema";

interface MessageInputProps {
  onSend: (message: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  isStreaming?: boolean;
  limitReached?: boolean;
}

export function MessageInput({ onSend, onStop, disabled, isStreaming, limitReached }: MessageInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "inherit";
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
        className="flex items-center gap-3 p-4 bg-destructive/5 border-t border-destructive/20"
        data-testid="limit-reached-banner"
      >
        <div className="flex items-center justify-center w-9 h-9 rounded-full bg-destructive/10 shrink-0">
          <Ban className="w-5 h-5 text-destructive" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-destructive">Daily limit reached</p>
          <p className="text-xs text-muted-foreground">
            You've used all {DAILY_PROMPT_LIMIT} prompts for today. Your limit resets at midnight — come back tomorrow!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex items-end gap-2 p-4 bg-background/80 backdrop-blur-sm border-t border-border/50">
      <div className="relative flex-1">
        <Textarea
          ref={textareaRef}
          data-testid="input-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          disabled={disabled || isStreaming}
          rows={1}
          className="min-h-[52px] max-h-[200px] w-full resize-none rounded-2xl border-border bg-secondary/30 px-4 py-3.5 pr-12 text-sm shadow-inner focus-visible:ring-1 focus-visible:ring-primary/20"
        />
        <div className="absolute right-3 top-3">
          {isStreaming ? (
            <Button
              data-testid="button-stop"
              size="icon"
              variant="destructive"
              className="h-8 w-8 rounded-full shadow-sm hover:scale-105 transition-transform"
              onClick={onStop}
            >
              <StopCircle className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              data-testid="button-send"
              size="icon"
              className={cn(
                "h-8 w-8 rounded-lg shadow-sm transition-all duration-200",
                message.trim()
                  ? "bg-primary text-primary-foreground hover:scale-105 hover:shadow-md"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
              disabled={!message.trim() || disabled}
              onClick={handleSubmit}
            >
              <SendHorizontal className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      <div className="hidden text-xs text-muted-foreground lg:block pb-4">
        <span className="flex items-center gap-1">
          Press{" "}
          <kbd className="inline-flex h-5 items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            Enter
          </kbd>{" "}
          to send
        </span>
      </div>
    </div>
  );
}
