import { describe, expect, it } from "vitest";
import { askAgain, type Rule } from "../ask.js";
import type { Message } from "../types.js";

const start: Message[] = [{ role: "user", content: "Q" }];
const script = (texts: string[]) => {
  const asked: Array<{ messages: Message[]; index: number }> = [];
  return { asked, ask: async (messages: Message[], index: number) => { asked.push({ messages, index }); return { text: texts[asked.length - 1] }; } };
};
const read = (text: string) => (text.startsWith("?") ? null : { text });
const refuse = (what: string, limit = 1): Rule<{ text: string }> => ({
  limit,
  again: (r, replyText, messages) => (r.text.includes(what) ? [...messages, { role: "assistant", content: replyText }, { role: "user", content: `not ${what}` }] : null),
});

describe("askAgain: a reply that breaks a rule is refused and asked for again, a bounded number of times", () => {
  it("a reply that reads and breaks nothing is the answer, asked once", async () => {
    const s = script(["fine"]);
    const out = await askAgain({ ask: s.ask, read, messages: start, rules: [refuse("step")], unreadable: 2, most: 4 });
    expect(out.read).toEqual({ text: "fine" });
    expect(out.text).toBe("fine");
    expect(out.replies).toEqual([{ text: "fine" }]);
    expect(out.messages).toBe(start);
    expect(s.asked).toEqual([{ messages: start, index: 0 }]);
  });
  it("a reply that breaks a rule is asked again with what the rule says, and the second is taken", async () => {
    const s = script(["a step", "whole"]);
    const out = await askAgain({ ask: s.ask, read, messages: start, rules: [refuse("step")], unreadable: 2, most: 4 });
    expect(out.read).toEqual({ text: "whole" });
    expect(s.asked[1]).toEqual({ messages: [...start, { role: "assistant", content: "a step" }, { role: "user", content: "not step" }], index: 1 });
    expect(out.messages).toBe(s.asked[1].messages);
  });
  it("each rule refuses only up to its limit, so the reply that breaks it again is taken as it is", async () => {
    const s = script(["a step", "a step still"]);
    const out = await askAgain({ ask: s.ask, read, messages: start, rules: [refuse("step")], unreadable: 2, most: 4 });
    expect(out.read).toEqual({ text: "a step still" });
    expect(out.replies).toHaveLength(2);
  });
  it("rules are tried in order, each with its own count, and a later rule builds on the request as it then stands", async () => {
    const s = script(["a step", "a repeat", "fine"]);
    const out = await askAgain({ ask: s.ask, read, messages: start, rules: [refuse("step"), refuse("repeat")], unreadable: 2, most: 4 });
    expect(out.read).toEqual({ text: "fine" });
    expect(s.asked[2].messages.map((m) => m.content)).toEqual(["Q", "a step", "not step", "a repeat", "not repeat"]);
  });
  it("a reply that cannot be read is asked for again as it was asked, up to the number allowed, and then nothing is read", async () => {
    const s = script(["?", "?", "never asked"]);
    const out = await askAgain({ ask: s.ask, read, messages: start, rules: [], unreadable: 2, most: 4 });
    expect(out.read).toBeNull();
    expect(out.text).toBe("");
    expect(s.asked.map((a) => a.messages)).toEqual([start, start]);
    const one = script(["?", "fine"]);
    expect((await askAgain({ ask: one.ask, read, messages: start, rules: [], unreadable: 1, most: 4 })).read).toBeNull();
    expect(one.asked).toHaveLength(1);
  });
  it("keeps the last reply that could be read when a later one cannot, unless told to keep only the last", async () => {
    const texts = ["a step", "?", "?"];
    const kept = await askAgain({ ask: script(texts).ask, read, messages: start, rules: [refuse("step")], unreadable: 2, most: 4 });
    expect(kept.read).toEqual({ text: "a step" });
    expect(kept.text).toBe("a step");
    expect(kept.replies).toHaveLength(3);
    const last = await askAgain({ ask: script(texts).ask, read, messages: start, rules: [refuse("step")], unreadable: 2, most: 4, keep: "last" });
    expect(last.read).toBeNull();
  });
  it("never asks more than the most allowed, and the last readable reply stands", async () => {
    const s = script(["a step", "a step", "a step", "a step"]);
    const out = await askAgain({ ask: s.ask, read, messages: start, rules: [refuse("step", 9)], unreadable: 2, most: 3 });
    expect(s.asked).toHaveLength(3);
    expect(out.read).toEqual({ text: "a step" });
  });
});
