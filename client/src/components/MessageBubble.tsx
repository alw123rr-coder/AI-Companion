import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, User } from "lucide-react";
import { motion } from "framer-motion";

interface MessageBubbleProps {
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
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
                const match = /language-(\w+)/.exec(className || '');
                const isInline = !match && !className?.includes('language');
                return isInline ? (
                  <code className="bg-secondary/50 px-1.5 py-0.5 rounded font-mono text-sm" {...props}>
                    {children}
                  </code>
                ) : (
                  <pre className="bg-secondary/50 p-4 rounded-lg overflow-x-auto border border-border/50 my-4">
                    <code className={className} {...props}>
                      {children}
                    </code>
                  </pre>
                );
              }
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
