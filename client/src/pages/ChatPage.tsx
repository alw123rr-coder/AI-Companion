import { useParams } from "wouter";
import { useConversation, useChatStream, useUsage } from "@/hooks/use-chat";
import { MessageBubble } from "@/components/MessageBubble";
import { MessageInput } from "@/components/MessageInput";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, AlertCircle, Bot } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const conversationId = parseInt(id!);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: conversation, isLoading, isError, error: fetchError } = useConversation(conversationId);
  const { sendMessage, stopStream, streamingContent, isStreaming, error: streamError } = useChatStream({ conversationId });
  const { data: usage } = useUsage();
  const limitReached = usage ? usage.remaining === 0 : false;

  const [optimisticMessage, setOptimisticMessage] = useState<string | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [conversation?.messages, streamingContent, optimisticMessage]);

  const handleSend = async (content: string) => {
    setOptimisticMessage(content);
    await sendMessage(content);
    setOptimisticMessage(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-sm">Loading conversation…</span>
        </div>
      </div>
    );
  }

  if (isError || !conversation) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-destructive/10">
          <AlertCircle className="w-6 h-6 text-destructive" />
        </div>
        <div className="text-center">
          <p className="font-medium text-foreground">{fetchError?.message || "Conversation not found"}</p>
          <p className="text-sm mt-1">Try selecting a different conversation from the sidebar.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="h-14 border-b border-border/50 flex items-center px-5 gap-3 bg-background/80 backdrop-blur-md z-20 sticky top-0 shrink-0">
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10">
          <Bot className="w-4 h-4 text-primary" />
        </div>
        <h2 className="font-semibold text-sm text-foreground/90 truncate">
          {conversation.title || "Chat"}
        </h2>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 w-full">
        <div className="flex flex-col w-full max-w-3xl mx-auto py-4 min-h-full">
          {conversation.messages.length === 0 && !optimisticMessage ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm">No messages yet</p>
                <p className="text-muted-foreground/50 text-xs">Type a message below to get started</p>
              </div>
            </div>
          ) : null}

          <AnimatePresence initial={false}>
            {conversation.messages.map((msg: any) => (
              <MessageBubble
                key={msg.id}
                role={msg.role as "user" | "assistant"}
                content={msg.content}
              />
            ))}

            {optimisticMessage && (
              <MessageBubble
                key="optimistic"
                role="user"
                content={optimisticMessage}
              />
            )}

            {isStreaming && (
              <MessageBubble
                key="streaming"
                role="assistant"
                content={streamingContent}
                isStreaming={true}
              />
            )}
          </AnimatePresence>

          {streamError && (
            <div className="mx-8 my-3 px-4 py-3 rounded-xl bg-destructive/8 border border-destructive/20 text-sm text-destructive">
              {streamError}. Please try again.
            </div>
          )}

          <div ref={scrollRef} className="h-2" />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="w-full max-w-3xl mx-auto z-20 shrink-0">
        <MessageInput
          onSend={handleSend}
          onStop={stopStream}
          disabled={isStreaming || limitReached}
          isStreaming={isStreaming}
          limitReached={limitReached}
          conversationId={conversationId}
        />
      </div>
    </div>
  );
}
