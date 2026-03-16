import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, User, Copy, Check } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useCallback } from "react";

interface MessageBubbleProps {
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

function CodeBlock({ className, children }: { className?: string; children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    const text = String(children).replace(/\n$/, "");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [children]);

  const language = /language-(\w+)/.exec(className || "")?.[1];

  return (
    <div className="relative my-4 rounded-xl border border-border/60 overflow-hidden shadow-md shadow-black/20">
      <div className="flex items-center justify-between bg-[hsl(226,16%,11%)] px-4 py-2.5 border-b border-border/50">
        <span className="text-[11px] text-muted-foreground font-mono font-medium tracking-wide uppercase">
          {language ?? "code"}
        </span>
        <button
          data-testid="button-copy-code"
          onClick={handleCopy}
          className={cn(
            "flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-md font-medium transition-all duration-150",
            copied
              ? "bg-green-500/20 text-green-400 border border-green-500/30"
              : "bg-secondary/60 text-muted-foreground border border-border/60 hover:bg-secondary hover:text-foreground"
          )}
        >
          {copied ? (
            <><Check className="h-3 w-3" />Copied!</>
          ) : (
            <><Copy className="h-3 w-3" />Copy</>
          )}
        </button>
      </div>
      <pre className="bg-[hsl(226,16%,8%)] p-4 overflow-x-auto text-[13px] leading-relaxed">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

export function MessageBubble({ role, content, isStreaming }: MessageBubbleProps) {
  const isUser = role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      data-testid={`message-${role}`}
      className={cn(
        "flex w-full gap-3 px-4 md:px-8 py-5",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div className={cn(
        "flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-xl shadow-sm mt-0.5",
        isUser
          ? "bg-secondary border border-border/60 text-muted-foreground"
          : "bg-gradient-to-br from-primary/80 to-primary text-primary-foreground shadow-primary/20"
      )}>
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      {/* Bubble */}
      <div className={cn(
        "flex flex-col gap-1 max-w-[85%]",
        isUser ? "items-end" : "items-start flex-1"
      )}>
        <span className="text-[11px] font-medium text-muted-foreground/60 px-1">
          {isUser ? "You" : "Assistant"}
        </span>

        <div className={cn(
          "rounded-2xl text-sm leading-7",
          isUser
            ? "bg-primary/10 border border-primary/20 text-foreground px-4 py-3 rounded-tr-sm"
            : "text-foreground/95 w-full"
        )}>
          {isUser ? (
            <p className="whitespace-pre-wrap">{content}</p>
          ) : (
            <div className="prose prose-neutral dark:prose-invert max-w-none text-sm">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ className, children, ...props }) {
                    const isBlock = /language-(\w+)/.exec(className || "") || String(children).includes("\n");
                    if (isBlock) {
                      return <CodeBlock className={className}>{children}</CodeBlock>;
                    }
                    return (
                      <code
                        className="bg-accent/40 px-1.5 py-0.5 rounded-md font-mono text-[13px] border border-primary/10 text-primary/80"
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  },
                  pre({ children }) {
                    return <>{children}</>;
                  },
                }}
              >
                {content}
              </ReactMarkdown>
              {isStreaming && (
                <span className="inline-block w-2 h-[1em] ml-0.5 align-middle bg-primary rounded-sm animate-pulse" />
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
