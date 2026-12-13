import type { ChatMessage, NpcModel } from "./model.js";

/** A scripted NPC for tests: replays its replies in order and keeps every message list it was shown. */
export function scriptedNpc(replies: readonly string[]): NpcModel & { seen: ChatMessage[][] } {
  const queue = [...replies];
  const seen: ChatMessage[][] = [];
  const npc = async (messages: readonly ChatMessage[]) => {
    seen.push(messages.map((m) => ({ ...m })));
    const next = queue.shift();
    if (next === undefined) throw new Error("scripted NPC: script exhausted");
    return { text: next, meta: { scripted: true } };
  };
  return Object.assign(npc, { seen });
}
