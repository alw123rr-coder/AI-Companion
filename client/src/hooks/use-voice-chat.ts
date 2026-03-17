import { useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { api } from "@shared/routes";

export type VoiceState = "idle" | "recording" | "processing" | "playing" | "error";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      resolve(dataUrl.split(",")[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function playPCM16Chunks(chunks: Uint8Array[]): Promise<void> {
  if (chunks.length === 0) return;

  const totalBytes = chunks.reduce((sum, c) => sum + c.length, 0);
  const pcmBytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    pcmBytes.set(chunk, offset);
    offset += chunk.length;
  }

  // Convert PCM16 LE signed int → Float32
  const sampleCount = pcmBytes.length / 2;
  const float32 = new Float32Array(sampleCount);
  const view = new DataView(pcmBytes.buffer);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }

  // gpt-audio outputs PCM16 at 24kHz mono
  const ctx = new AudioContext({ sampleRate: 24000 });
  const audioBuffer = ctx.createBuffer(1, sampleCount, 24000);
  audioBuffer.copyToChannel(float32, 0);

  return new Promise((resolve) => {
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    source.onended = () => {
      ctx.close();
      resolve();
    };
    source.start();
  });
}

export function useVoiceChat({ conversationId }: { conversationId: number }) {
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const abortRef = useRef(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Defined first so stopRecording can correctly depend on it
  const sendVoiceMessage = useCallback(async (audio: string) => {
    const pcmChunks: Uint8Array[] = [];

    try {
      const response = await fetch(`/api/conversations/${conversationId}/voice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio }),
        credentials: "include",
      });

      if (response.status === 429) {
        const data = await response.json();
        toast({
          title: "Daily limit reached",
          description: data.message || "You've used all your prompts for today.",
          variant: "destructive",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/usage/today"] });
        queryClient.invalidateQueries({ queryKey: ["/api/usage/voice/today"] });
        setVoiceState("idle");
        return;
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to process voice message");
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));

            if (event.type === "audio" && event.data) {
              const binaryStr = atob(event.data);
              const bytes = new Uint8Array(binaryStr.length);
              for (let i = 0; i < binaryStr.length; i++) {
                bytes[i] = binaryStr.charCodeAt(i);
              }
              pcmChunks.push(bytes);
            }

            if (event.type === "error") {
              throw new Error(event.error);
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue;
            throw e;
          }
        }
      }

      // Refresh conversation messages and usage counters
      queryClient.invalidateQueries({ queryKey: [api.conversations.get.path, conversationId] });
      queryClient.invalidateQueries({ queryKey: ["/api/usage/today"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usage/voice/today"] });

      // Play the audio response
      if (pcmChunks.length > 0) {
        setVoiceState("playing");
        await playPCM16Chunks(pcmChunks);
      }

      setVoiceState("idle");
    } catch (err) {
      console.error("Voice chat error:", err);
      const msg = err instanceof Error ? err.message : "Voice chat failed";
      setError(msg);
      setVoiceState("error");
      toast({ title: "Voice error", description: msg, variant: "destructive" });
    }
  }, [conversationId, queryClient, toast]);

  const startRecording = useCallback(async () => {
    if (voiceState !== "idle" && voiceState !== "error") return;

    try {
      setError(null);
      abortRef.current = false;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.start(100);
      setVoiceState("recording");
    } catch (err) {
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Microphone access was denied. Please allow microphone access and try again."
          : "Could not start recording. Please check your microphone.";
      setError(msg);
      setVoiceState("error");
      toast({ title: "Microphone error", description: msg, variant: "destructive" });
    }
  }, [voiceState, toast]);

  // Defined after sendVoiceMessage so it can correctly depend on it
  const stopRecording = useCallback(async () => {
    const mediaRecorder = mediaRecorderRef.current;
    if (!mediaRecorder || mediaRecorder.state === "inactive") return;

    setVoiceState("processing");

    return new Promise<void>((resolve) => {
      mediaRecorder.onstop = async () => {
        mediaRecorder.stream.getTracks().forEach((t) => t.stop());

        if (abortRef.current) {
          setVoiceState("idle");
          resolve();
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        if (audioBlob.size === 0) {
          setError("No audio recorded");
          setVoiceState("error");
          resolve();
          return;
        }

        const base64 = await blobToBase64(audioBlob);
        await sendVoiceMessage(base64);
        resolve();
      };

      mediaRecorder.stop();
    });
  }, [sendVoiceMessage]);

  const cancel = useCallback(() => {
    abortRef.current = true;
    const mediaRecorder = mediaRecorderRef.current;
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stream.getTracks().forEach((t) => t.stop());
      mediaRecorder.stop();
    }
    setVoiceState("idle");
    setError(null);
  }, []);

  const toggle = useCallback(async () => {
    if (voiceState === "recording") {
      await stopRecording();
    } else if (voiceState === "idle" || voiceState === "error") {
      await startRecording();
    }
  }, [voiceState, startRecording, stopRecording]);

  return { voiceState, error, toggle, cancel };
}
