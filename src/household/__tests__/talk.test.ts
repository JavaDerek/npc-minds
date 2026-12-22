import { describe, expect, it } from "vitest";
import { CONVERSATION, addressed, asks, converse, hearers, saidBefore, wordsOf } from "../talk.js";

const people = [{ id: "ann", name: "Ann", room: "kitchen" }, { id: "ben", name: "Ben", room: "kitchen" }, { id: "cy", name: "Cy", room: "hall" }];

describe("a line's words, and whether it was said before", () => {
  it("compares letters and numbers in small letters, with single spaces", () => {
    expect(wordsOf("  Tea,  ANYONE?! ")).toBe("tea anyone");
    expect(wordsOf(null)).toBe("");
  });
  it("finds this person's latest line with the same words, and nobody else's", () => {
    const acts = [{ who: "ann", start: 10, say: "Tea, anyone?" }, { who: "ben", start: 20, say: "Not now." }, { who: "ann", start: 30, say: "tea anyone" }];
    expect(saidBefore(acts, "ann", "TEA ANYONE")).toBe(acts[2]);
    expect(saidBefore(acts, "ann", "Not now.")).toBeNull();
    expect(saidBefore(acts, "ann", "...")).toBeNull();
  });
  it("with a minute to count from, a line said earlier than it is not said before (a client with days in its memory)", () => {
    const acts = [{ who: "ann", start: 10, say: "Good morning" }, { who: "ann", start: 1450, say: "Good night" }];
    expect(saidBefore(acts, "ann", "Good morning")).toBe(acts[0]);
    expect(saidBefore(acts, "ann", "Good morning", 1440)).toBeNull();
    expect(saidBefore(acts, "ann", "Good night", 1440)).toBe(acts[1]);
  });
  it("a line asks something only by its question mark", () => {
    expect(asks("Tea?")).toBe(true);
    expect(asks("Tea\uFF1F")).toBe(true);
    expect(asks("I wonder what is for tea.")).toBe(false);
    expect(asks(null)).toBe(false);
  });
});

describe("who a line is to", () => {
  it("is those the TO line names, in the household's order, or every other person", () => {
    expect(addressed(people, "ann", "Cy and Ben")).toEqual(["ben", "cy"]);
    expect(addressed(people, "ann", "everyone")).toEqual(["ben", "cy"]);
    expect(addressed(people, "ann", undefined)).toEqual(["ben", "cy"]);
    expect(addressed(people, "ann", "Ann")).toEqual(["ben", "cy"]);
  });
  it("is heard by those named wherever they are, and with nobody named only by those in the room it is said in", () => {
    expect(hearers(people, "ann", "Cy")).toEqual(["cy"]);
    expect(hearers(people, "ann", "everyone")).toEqual(["ben"]);
    expect(hearers(people, "ann", undefined, "hall")).toEqual(["cy"]);
    expect(hearers(people, "ann", "Ben, Cy")).toEqual(["ben"]);
  });
});

describe("converse: a line that asks something is answered at once, and the answers to it, up to a cap", () => {
  const line = (who: string, say: string | null, to: string[]) => ({ who, say, to });
  it("asks nobody when the line asks nothing", async () => {
    const asked: string[] = [];
    await converse(line("ann", "Tea is ready.", ["ben"]), { canAnswer: () => true, answer: async (id) => { asked.push(id); return line(id, null, []); } });
    expect(asked).toEqual([]);
  });
  it("asks each one it is to who can answer, never the speaker, and an answer that asks is answered in turn", async () => {
    const asked: string[] = [];
    const answers: Record<string, ReturnType<typeof line>[]> = { ben: [line("ben", "With milk?", ["ann"])], ann: [line("ann", "Yes.", ["ben"])] };
    await converse(line("ann", "Tea?", ["ann", "ben", "cy"]), {
      canAnswer: (id) => id !== "cy",
      answer: async (id, to) => { asked.push(`${id}<${to.who}`); return answers[id].shift() ?? line(id, null, []); },
    });
    expect(asked).toEqual(["ben<ann", "ann<ben"]);
  });
  it("stops at the cap, the first line among them, and when told to stop", async () => {
    let n = 0;
    const ping = async (id: string) => { n += 1; return line(id, "And you?", [id === "ann" ? "ben" : "ann"]); };
    await converse(line("ann", "And you?", ["ben"]), { canAnswer: () => true, answer: ping });
    expect(n).toBe(CONVERSATION - 1);
    n = 0;
    await converse(line("ann", "And you?", ["ben"]), { cap: 3, canAnswer: () => true, answer: ping });
    expect(n).toBe(2);
    n = 0;
    await converse(line("ann", "And you?", ["ben"]), { canAnswer: () => true, answer: ping, stop: () => n >= 1 });
    expect(n).toBe(1);
  });
});
