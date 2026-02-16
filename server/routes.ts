import type { Express } from "express";
import { createServer, type Server } from "http";
import { registerChatRoutes } from "./replit_integrations/chat";
import { storage } from "./storage";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Register the chat routes from the integration
  registerChatRoutes(app);

  // Optional: Add a seed function if needed, or just let the user create chats.
  // We can seed a default conversation if none exists.
  const existingConversations = await storage.getAllConversations();
  if (existingConversations.length === 0) {
    await storage.createConversation("Welcome Chat");
  }

  return httpServer;
}
