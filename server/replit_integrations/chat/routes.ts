import express, { type Express, type Request, type Response } from "express";
import OpenAI from "openai";
import { chatStorage } from "./storage";
import { DAILY_PROMPT_LIMIT, DAILY_VOICE_LIMIT } from "@shared/schema";
import { ensureCompatibleFormat, speechToText } from "../audio/client";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

// Body parser with 50MB limit for audio payloads
const largeBodyParser = express.json({ limit: "50mb" });

export function registerChatRoutes(app: Express): void {
  // Get all conversations
  app.get("/api/conversations", async (req: Request, res: Response) => {
    try {
      const conversations = await chatStorage.getAllConversations();
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  // Get single conversation with messages
  app.get("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const conversation = await chatStorage.getConversation(id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      const messages = await chatStorage.getMessagesByConversation(id);
      res.json({ ...conversation, messages });
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  // Create new conversation
  app.post("/api/conversations", async (req: Request, res: Response) => {
    try {
      const { title } = req.body;
      const conversation = await chatStorage.createConversation(title || "New Chat");
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  // Delete conversation
  app.delete("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await chatStorage.deleteConversation(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ error: "Failed to delete conversation" });
    }
  });

  // Get today's text usage
  app.get("/api/usage/today", async (req: Request, res: Response) => {
    try {
      const count = await chatStorage.getTodayUsage();
      res.json({ count, limit: DAILY_PROMPT_LIMIT, remaining: Math.max(0, DAILY_PROMPT_LIMIT - count) });
    } catch (error) {
      console.error("Error fetching usage:", error);
      res.status(500).json({ error: "Failed to fetch usage" });
    }
  });

  // Get today's voice usage
  app.get("/api/usage/voice/today", async (req: Request, res: Response) => {
    try {
      const count = await chatStorage.getTodayVoiceUsage();
      res.json({ count, limit: DAILY_VOICE_LIMIT, remaining: Math.max(0, DAILY_VOICE_LIMIT - count) });
    } catch (error) {
      console.error("Error fetching voice usage:", error);
      res.status(500).json({ error: "Failed to fetch voice usage" });
    }
  });

  // Send text message and get AI response (streaming)
  app.post("/api/conversations/:id/messages", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { content } = req.body;

      const todayCount = await chatStorage.getTodayUsage();
      if (todayCount >= DAILY_PROMPT_LIMIT) {
        return res.status(429).json({
          error: "Daily limit reached",
          message: `You've used all ${DAILY_PROMPT_LIMIT} prompts for today. Come back tomorrow!`,
          limit: DAILY_PROMPT_LIMIT,
          count: todayCount,
        });
      }

      await chatStorage.incrementTodayUsage();
      await chatStorage.createMessage(conversationId, "user", content);

      const messages = await chatStorage.getMessagesByConversation(conversationId);
      const chatMessages = messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: chatMessages,
        stream: true,
        max_completion_tokens: 8192,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const chunkContent = chunk.choices[0]?.delta?.content || "";
        if (chunkContent) {
          fullResponse += chunkContent;
          res.write(`data: ${JSON.stringify({ content: chunkContent })}\n\n`);
        }
      }

      await chatStorage.createMessage(conversationId, "assistant", fullResponse);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error sending message:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to send message" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to send message" });
      }
    }
  });

  // Send voice message: record → transcribe → AI voice response (streaming SSE)
  app.post("/api/conversations/:id/voice", largeBodyParser, async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { audio, voice = "alloy" } = req.body;

      if (!audio) {
        return res.status(400).json({ error: "Audio data (base64) is required" });
      }

      // Check voice-specific daily limit
      const todayVoiceCount = await chatStorage.getTodayVoiceUsage();
      if (todayVoiceCount >= DAILY_VOICE_LIMIT) {
        return res.status(429).json({
          error: "Voice limit reached",
          message: `You've used all ${DAILY_VOICE_LIMIT} voice messages for today. Come back tomorrow!`,
          limit: DAILY_VOICE_LIMIT,
          count: todayVoiceCount,
        });
      }

      await chatStorage.incrementTodayVoiceUsage();

      // Auto-detect and convert audio format (WebM → WAV if needed)
      const rawBuffer = Buffer.from(audio, "base64");
      const { buffer: audioBuffer, format } = await ensureCompatibleFormat(rawBuffer);

      // Transcribe user speech
      const userTranscript = await speechToText(audioBuffer, format);

      if (!userTranscript.trim()) {
        return res.status(400).json({ error: "No speech detected. Please try again." });
      }

      // Save user message
      await chatStorage.createMessage(conversationId, "user", userTranscript);

      // Load full conversation history
      const messages = await chatStorage.getMessagesByConversation(conversationId);
      const chatHistory = messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      // Set up SSE
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      // Immediately send back the transcript so the UI can show it
      res.write(`data: ${JSON.stringify({ type: "user_transcript", data: userTranscript })}\n\n`);

      // Stream voice response from gpt-audio (PCM16 output)
      const stream = await openai.chat.completions.create({
        model: "gpt-audio",
        modalities: ["text", "audio"],
        audio: { voice, format: "pcm16" },
        messages: chatHistory,
        stream: true,
      } as any);

      let assistantTranscript = "";

      for await (const chunk of stream as any) {
        const delta = chunk.choices?.[0]?.delta as any;
        if (!delta) continue;

        if (delta?.audio?.transcript) {
          assistantTranscript += delta.audio.transcript;
          res.write(`data: ${JSON.stringify({ type: "transcript", data: delta.audio.transcript })}\n\n`);
        }

        if (delta?.audio?.data) {
          res.write(`data: ${JSON.stringify({ type: "audio", data: delta.audio.data })}\n\n`);
        }
      }

      // Save assistant response
      await chatStorage.createMessage(conversationId, "assistant", assistantTranscript);

      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error processing voice message:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: "error", error: "Failed to process voice message" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to process voice message" });
      }
    }
  });
}
