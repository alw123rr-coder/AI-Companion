import { db } from "../../db";
import { conversations, messages, dailyUsage } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";

export interface IChatStorage {
  getConversation(id: number): Promise<typeof conversations.$inferSelect | undefined>;
  getAllConversations(): Promise<(typeof conversations.$inferSelect)[]>;
  createConversation(title: string): Promise<typeof conversations.$inferSelect>;
  deleteConversation(id: number): Promise<void>;
  getMessagesByConversation(conversationId: number): Promise<(typeof messages.$inferSelect)[]>;
  createMessage(conversationId: number, role: string, content: string): Promise<typeof messages.$inferSelect>;
  getTodayUsage(): Promise<number>;
  incrementTodayUsage(): Promise<number>;
}

function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export const chatStorage: IChatStorage = {
  async getConversation(id: number) {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conversation;
  },

  async getAllConversations() {
    return db.select().from(conversations).orderBy(desc(conversations.createdAt));
  },

  async createConversation(title: string) {
    const [conversation] = await db.insert(conversations).values({ title }).returning();
    return conversation;
  },

  async deleteConversation(id: number) {
    await db.delete(messages).where(eq(messages.conversationId, id));
    await db.delete(conversations).where(eq(conversations.id, id));
  },

  async getMessagesByConversation(conversationId: number) {
    return db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.createdAt);
  },

  async createMessage(conversationId: number, role: string, content: string) {
    const [message] = await db.insert(messages).values({ conversationId, role, content }).returning();
    return message;
  },

  async getTodayUsage() {
    const date = getTodayDate();
    const [row] = await db.select().from(dailyUsage).where(eq(dailyUsage.date, date));
    return row?.count ?? 0;
  },

  async incrementTodayUsage() {
    const date = getTodayDate();
    const [row] = await db
      .insert(dailyUsage)
      .values({ date, count: 1 })
      .onConflictDoUpdate({
        target: dailyUsage.date,
        set: { count: sql`${dailyUsage.count} + 1` },
      })
      .returning();
    return row.count;
  },
};
