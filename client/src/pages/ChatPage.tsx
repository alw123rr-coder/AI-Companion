import { useParams } from "wouter";
import { useConversation, useChatStream, useUsage } from "@/hooks/use-chat";
import { MessageBubble } from "@/components/MessageBubble";
import { MessageInput } from "@/components/MessageInput";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, AlertCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const conversationId = parseInt(id!);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Fetch full conversation history
  const { data: conversation, isLoading, isError, error: fetchError } = useConversation(conversationId);
  
  // Handle streaming new messages
  const { 
    sendMessage, 
    stopStream, 
    streamingContent, 
    isStreaming, 
    error: streamError 
  } = useChatStream({ conversationId });

  const { data: usage } = useUsage();
  const limitReached = usage ? usage.remaining === 0 : false;

  // Store optimistic user message while sending
  const [optimisticMessage, setOptimisticMessage] = useState<string | null>(null);

  // Auto-scroll to bottom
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
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !conversation) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
        <AlertCircle className="w-8 h-8 text-destructive" />
        <p>{fetchError?.message || "Conversation not found"}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background relative">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background pointer-events-none z-10" />
      
      {/* Header */}
      <div className="h-14 border-b border-border/50 flex items-center px-6 bg-background/80 backdrop-blur-md z-20 sticky top-0">
        <h2 className="font-semibold text-sm truncate opacity-90">
          {conversation.title || "Chat"}
        </h2>
      </div>

      <ScrollArea className="flex-1 w-full">
        <div className="flex flex-col w-full max-w-4xl mx-auto pb-4 min-h-full">
          {/* Welcome Message if empty */}
          {conversation.messages.length === 0 && !optimisticMessage && (
            <div className="flex-1 flex items-center justify-center p-8 text-center text-muted-foreground">
              <p>Start the conversation by typing a message below.</p>
            </div>
          )}

          {/* Message History */}
          <div className="flex flex-col w-full">
            <AnimatePresence initial={false}>
              {conversation.messages.map((msg: any) => (
                <MessageBubble 
                  key={msg.id} 
                  role={msg.role as "user" | "assistant"} 
                  content={msg.content} 
                />
              ))}
              
              {/* Optimistic User Message */}
              {optimisticMessage && (
                <MessageBubble 
                  key="optimistic" 
                  role="user" 
                  content={optimisticMessage} 
                />
              )}

              {/* Streaming Assistant Response */}
              {isStreaming && (
                <MessageBubble 
                  key="streaming" 
                  role="assistant" 
                  content={streamingContent} 
                  isStreaming={true} 
                />
              )}

              {/* Error State */}
              {streamError && (
                <div className="p-4 mx-8 my-2 rounded-lg bg-destructive/10 text-destructive text-sm border border-destructive/20">
                  Error: {streamError}. Please try again.
                </div>
              )}
            </AnimatePresence>
            <div ref={scrollRef} className="h-4" />
          </div>
        </div>
      </ScrollArea>

      <div className="w-full max-w-4xl mx-auto z-20">
        <MessageInput
          onSend={handleSend}
          onStop={stopStream}
          disabled={isStreaming || limitReached}
          isStreaming={isStreaming}
          limitReached={limitReached}
        />
      </div>
    </div>
  );
}
