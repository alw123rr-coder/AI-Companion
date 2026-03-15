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
    <div className="relative group my-4 rounded-lg border border-border/50 overflow-hidden">
      <div className="flex items-center justify-between bg-secondary/80 px-4 py-2 border-b border-border/50">
        <span className="text-xs text-muted-foreground font-mono">
          {language ?? "code"}
        </span>
        <button
          data-testid="button-copy-code"
          onClick={handleCopy}
          className={cn(
            "flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md font-medium transition-all duration-150",
            copied
              ? "bg-green-500/20 text-green-400 border border-green-500/30"
              : "bg-background/50 text-muted-foreground border border-border/50 hover:bg-background hover:text-foreground hover:border-border"
          )}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="bg-secondary/30 p-4 overflow-x-auto">
        <code className={className}>
          {children}
        </code>
      </pre>
    </div>
  );
}

export function MessageBubble({ role, content, isStreaming }: MessageBubbleProps) {
  const isUser = role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={cn(
        "flex w-full gap-4 py-6 px-4 md:px-8 hover:bg-secondary/20 transition-colors",
        isUser ? "" : "bg-transparent"
      )}
    >
      <div className={cn(
        "flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-lg border shadow-sm",
        isUser ? "bg-background border-border" : "bg-primary text-primary-foreground border-primary"
      )}>
        {isUser ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
      </div>

      <div className="flex-1 space-y-2 overflow-hidden">
        <div className="prose prose-neutral dark:prose-invert max-w-none text-sm leading-7">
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
                    className="bg-secondary/50 px-1.5 py-0.5 rounded font-mono text-sm"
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
            <span className="inline-block w-2 h-4 ml-1 align-middle bg-primary animate-pulse" />
          )}
        </div>
      </div>
    </motion.div>
  );
}
