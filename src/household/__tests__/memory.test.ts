import { describe, expect, it } from "vitest";
import {
  DONE_TODAY, HEARD, MOST_OF_DAY, REMEMBERED, clock, clockWords, dayWords, doing, doneToday, hoursWords, mostOfDay, mostOfDayLine, talkLines, talkMemory, tookWords,
} from "../memory.js";
import type { Act } from "../types.js";

describe("the clock in words", () => {
  it("says the hour of a minute counted from a midnight, on any day", () => {
    expect(clockWords(425)).toBe("7:05 in the morning");
    expect(clockWords(0)).toBe("12:00 at night");
    expect(clockWords(12 * 60)).toBe("12:00 in the afternoon");
    expect(clockWords(1440 + 20 * 60 + 30)).toBe("8:30 in the evening");
    expect(clockWords(21 * 60)).toBe("9:00 at night");
    expect(clock(425)).toBe("07:05");
    expect(clock(1440 + 61)).toBe("01:01");
  });
  it("names the day a minute falls on from the weekday the run's first midnight began", () => {
    expect(dayWords(100, 0)).toBe("Monday");
    expect(dayWords(1440 + 5, 5)).toBe("Sunday");
    expect(dayWords(1440 * 2, 5)).toBe("Monday");
  });
  it("says minutes as hours and minutes", () => {
    expect([hoursWords(310), hoursWords(120), hoursWords(45), hoursWords(61), hoursWords(0)]).toEqual(["5 hours 10 minutes", "2 hours", "45 minutes", "1 hour 1 minute", "0 minutes"]);
  });
});

const act = (who: string, start: number, end: number, more: Partial<Act> = {}): Act => ({ who, start, end, do: `${who} does something.`, motion: "sit", room: "kitchen", ...more });

describe("what someone has done, with how long each thing took", () => {
  const acts = [
    act("ann", 1440 - 30, 1440 + 10, { do: "yesterday's" }),
    ...Array.from({ length: 10 }, (_, i) => act("ann", 1440 + 60 + i * 10, 1440 + 70 + i * 10, { do: `act ${i}` })),
    act("ben", 1440 + 60, 1440 + 600),
    { who: "ann", start: 1440 + 155, end: 1440 + 155, line: true, say: "Hello." } as Act,
  ];
  it("is their own acts of the day it now is, never lines, the latest few", () => {
    const today = doneToday(acts, "ann", 1440 + 200);
    expect(today).toHaveLength(DONE_TODAY);
    expect(today.map((a) => a.do)).toEqual(["act 2", "act 3", "act 4", "act 5", "act 6", "act 7", "act 8", "act 9"]);
  });
  it("says how long an act took, and when it was only a step, and nothing of an act that was refused", () => {
    expect(tookWords(act("ann", 0, 12))).toBe(" (12 minutes.)");
    expect(tookWords(act("ann", 0, 1))).toBe(" (1 minute.)");
    expect(tookWords(act("ann", 0, 2, { step: true }))).toBe(" (2 minutes: only a step.)");
    expect(tookWords(act("ann", 0, 2, { step: true, for: "breakfast" }))).toBe(" (2 minutes: only a step on the way to breakfast.)");
    expect(tookWords(act("ann", 0, 5, { refused: "taken" }))).toBe("");
  });
  it("knows the act someone is in the middle of: their latest, if it has not ended and was not refused", () => {
    expect(doing(acts, "ben", 1440 + 100)?.who).toBe("ben");
    expect(doing(acts, "ben", 1440 + 600)).toBeNull();
    expect(doing(acts, "ann", 1440 + 155)?.do).toBe("act 9");
    expect(doing([act("ann", 0, 50, { refused: "taken" })], "ann", 10)).toBeNull();
  });
});

describe("most of the day on one thing", () => {
  it("is the motion that has taken the most minutes up to now, when that is the least to be told of or more", () => {
    const acts = [act("ann", 0, 60, { motion: "type", do: "first" }), act("ann", 60, 90, { motion: "eat" }), act("ann", 90, 200, { motion: "type", do: "latest" })];
    expect(mostOfDay(acts, 150)).toEqual({ motion: "type", minutes: MOST_OF_DAY, count: 2, since: 0, latest: "latest" });
    expect(mostOfDay(acts, 149)).toBeNull();
  });
  it("leaves out acts with no motion, refused acts, and whatever the world counts as rest", () => {
    const acts = [act("ann", 0, 480, { motion: "lie", serves: "energy" }), act("ann", 480, 700, { motion: null }), act("ann", 700, 900, { motion: "sit", refused: "taken" })];
    expect(mostOfDay(acts, 900, { resting: (a) => a.serves === "energy" })).toBeNull();
    expect(mostOfDay(acts, 900)?.motion).toBe("lie");
  });
  it("is told with the person's own words for the latest of it", () => {
    expect(mostOfDayLine({ motion: "type", minutes: 310, count: 4, since: 545, latest: "Ann types at the desk." }))
      .toBe("Most of your day so far has gone on one thing: 5 hours 10 minutes in 4 acts since 09:05, the latest \"Ann types at the desk.\"");
  });
});

describe("what was said: one's own words, and what the others said where one was", () => {
  const name = (id: string) => ({ ann: "Ann", ben: "Ben", cy: "Cy" })[id] ?? id;
  const acts: Act[] = [
    act("ann", 0, 30, { room: "kitchen", say: "Tea, anyone?", to: ["ben", "cy"], n: 1 }),
    act("ben", 5, 60, { room: "kitchen", say: "Yes, Ann.", to: ["ann"], n: 2 }),
    act("cy", 6, 60, { room: "hall", say: "Where are my shoes?", to: ["ann", "ben"], n: 3 }),
    act("ann", 30, 50, { room: "hall", n: 4 }),
    act("cy", 40, 70, { room: "hall", say: "Found them.", to: ["ann"], n: 5 }),
  ];
  it("remembers their own lines and those said in the room they were in then; what is new since they last chose is told apart", () => {
    const { remembered, heard } = talkMemory(acts, "ann", "hall");
    expect(remembered.map((a) => a.n)).toEqual([1, 2]);
    expect(heard.map((a) => a.n)).toEqual([5]);
  });
  it("tells them in the order they were said, a line said to them alone marked so", () => {
    expect(talkLines(acts, "ann", { room: "hall", nameOf: name, others: 2 })).toEqual([
      "",
      "What you said before now, and what the others said where you were, the latest last:",
      "  You, at 00:00: \"Tea, anyone?\"",
      "  Ben, to you, at 00:05: \"Yes, Ann.\"",
      "",
      "Said in this room since you last chose:",
      "  Cy, to you, at 00:40: \"Found them.\"",
    ]);
  });
  it("tells when each line was said as the client words it, the clock where it does not", () => {
    const lines = talkLines(acts, "ann", { room: "hall", nameOf: name, others: 2, when: (a) => `${clock(a.start)} yesterday` });
    expect(lines).toContain("  You, at 00:00 yesterday: \"Tea, anyone?\"");
    expect(lines).toContain("  Cy, to you, at 00:40 yesterday: \"Found them.\"");
  });
  it("says nothing where nothing was said, and keeps only the latest of each", () => {
    expect(talkLines([act("ann", 0, 10)], "ann", { room: "kitchen", nameOf: name, others: 2 })).toEqual([]);
    const many: Act[] = [act("ann", 0, 5, { n: 0 }), ...Array.from({ length: 20 }, (_, i) => act("ben", 10 + i, 11 + i, { say: `line ${i}`, n: i + 1 })), act("ann", 40, 50, { n: 30 })];
    const earlier = talkLines(many.slice(0, 16), "ann", { room: "kitchen", nameOf: name, others: 2 });
    expect(earlier.filter((l) => l.startsWith("  Ben"))).toHaveLength(HEARD);
    const later = talkLines([...many, ...Array.from({ length: 3 }, (_, i) => act("ben", 60 + i, 61 + i, { say: `late ${i}`, n: 40 + i }))], "ann", { room: "kitchen", nameOf: name, others: 2 });
    expect(later.indexOf("Said in this room since you last chose:") - later.indexOf("What you said before now, and what the others said where you were, the latest last:") - 2).toBe(REMEMBERED);
  });
});
