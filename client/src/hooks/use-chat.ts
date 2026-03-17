import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useState, useCallback, useRef } from "react";
import { useToast } from "@/hooks/use-toast";

// ============================================
// REST HOOKS
// ============================================

export function useConversations() {
  return useQuery({
    queryKey: [api.conversations.list.path],
    queryFn: async () => {
      const res = await fetch(api.conversations.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch conversations");
      return await res.json();
    },
  });
}

export function useConversation(id: number) {
  return useQuery({
    queryKey: [api.conversations.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.conversations.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) throw new Error("Conversation not found");
      if (!res.ok) throw new Error("Failed to fetch conversation");
      return await res.json();
    },
    enabled: !!id && !isNaN(id),
  });
}

export function useCreateConversation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (title?: string) => {
      const res = await fetch(api.conversations.create.path, {
        method: api.conversations.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create conversation");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create new chat",
        variant: "destructive",
      });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.conversations.delete.path, { id });
      const res = await fetch(url, {
        method: api.conversations.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete conversation");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
      toast({
        title: "Deleted",
        description: "Conversation removed",
      });
    },
  });
}

export function useUsage() {
  return useQuery({
    queryKey: ["/api/usage/today"],
    queryFn: async () => {
      const res = await fetch("/api/usage/today", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch usage");
      return await res.json() as { count: number; limit: number; remaining: number };
    },
    refetchInterval: 30000,
  });
}

export function useVoiceUsage() {
  return useQuery({
    queryKey: ["/api/usage/voice/today"],
    queryFn: async () => {
      const res = await fetch("/api/usage/voice/today", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch voice usage");
      return await res.json() as { count: number; limit: number; remaining: number };
    },
    refetchInterval: 30000,
  });
}

// ============================================
// STREAMING HOOK
// ============================================

interface UseChatStreamProps {
  conversationId: number;
  onFinish?: () => void;
}

export function useChatStream({ conversationId, onFinish }: UseChatStreamProps) {
  const [streamingContent, setStreamingContent] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const sendMessage = useCallback(async (content: string) => {
    setStreamingContent("");
    setIsStreaming(true);
    setError(null);
    abortControllerRef.current = new AbortController();

    try {
      const url = buildUrl(api.conversations.createMessage.path, { id: conversationId });

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
        signal: abortControllerRef.current.signal,
        credentials: "include",
      });

      if (response.status === 429) {
        const data = await response.json();
        toast({
          title: "Daily limit reached",
          description: data.message || "You've used all your prompts for today. Come back tomorrow!",
          variant: "destructive",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/usage/today"] });
        return;
      }

      if (!response.ok) throw new Error("Failed to send message");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error("No response body");

      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;

        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const jsonStr = line.slice(6);
            if (jsonStr === "[DONE]") continue;

            try {
              const data = JSON.parse(jsonStr);
              if (data.error) throw new Error(data.error);
              if (data.content) {
                setStreamingContent((prev) => prev + data.content);
              }
            } catch (e) {
              console.warn("Failed to parse SSE chunk", e);
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        console.log("Stream aborted");
      } else {
        console.error("Streaming error:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
        toast({
          title: "Error",
          description: "Failed to send message",
          variant: "destructive",
        });
      }
    } finally {
      setIsStreaming(false);
      setStreamingContent("");
      queryClient.invalidateQueries({ queryKey: [api.conversations.get.path, conversationId] });
      queryClient.invalidateQueries({ queryKey: ["/api/usage/today"] });
      onFinish?.();
    }
  }, [conversationId, queryClient, onFinish, toast]);

  const stopStream = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
  }, []);

  return { sendMessage, stopStream, streamingContent, isStreaming, error };
}
