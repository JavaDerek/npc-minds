import { describe, expect, it } from "vitest";
import { dayMeasures } from "../measures.js";
import type { Act } from "../types.js";

const acts: Act[] = [
  { who: "ann", start: 0, end: 30, do: "a", say: "Tea, anyone?" },
  { who: "ben", start: 0, end: 60, do: "b", say: "Tea, anyone?" },
  { who: "ben", start: 10, end: 10, line: true, say: "Yes.", answers: 1 },
  { who: "ben", start: 20, end: 20, line: true, say: null, stops: 2 },
  { who: "ann", start: 30, end: 40, do: "", unreadable: true },
  { who: "ann", start: 40, end: 45, do: "c", refused: "taken", say: "Budge up." },
  { who: "ann", start: 45, end: 50, do: "d", say: "tea anyone", cutShortBy: "hunger" },
  { who: "ben", start: 46, end: 46, line: true, say: "Yes.", told: "waiting" },
];

describe("dayMeasures: what a day is judged by, counted from its acts and lines by closed keys", () => {
  it("counts choices, those unreadable, refused and cut short, and those with something said", () => {
    expect(dayMeasures(acts)).toMatchObject({ acts: 5, unreadable: 1, refused: 1, cutShort: 1, began: 3, said: 3 });
  });
  it("counts the lines asked outside an act, those said aloud and those that stopped an act", () => {
    expect(dayMeasures(acts).lines).toEqual({ asked: 3, said: 2, stopped: 1 });
  });
  it("leaves out of the lines whatever the world counts elsewhere", () => {
    expect(dayMeasures(acts, { counted: (line) => !line.told }).lines).toEqual({ asked: 2, said: 1, stopped: 1 });
  });
  it("counts a line of anyone's said word for word as one of their own before, in an act or outside one", () => {
    expect(dayMeasures(acts).repeated).toBe(2);
    expect(dayMeasures(acts.slice(0, 2)).repeated).toBe(0);
  });
});
