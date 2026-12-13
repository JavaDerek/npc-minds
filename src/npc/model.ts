/** An NPC model: a chat in, a reply out. Ollama on the GPU host is the real one; tests script it. */
export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}
export interface NpcModelReply {
  text: string;
  meta: Record<string, unknown>;
}
export type NpcModel = (messages: readonly ChatMessage[]) => Promise<NpcModelReply>;
