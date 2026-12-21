import { describe, expect, it } from "vitest";
import { IDLE, MOST_ASKED, REPEAT_REFUSALS, STEP_REFUSALS, UNREADABLE, runOnClock, seedFor, type ClockWorld } from "../clock.js";

/** A world of people each busy until a minute; a turn makes whoever chooses busy for `lasts` minutes. */
function world(busy: Record<string, number>, lasts: number, extra: Partial<ClockWorld> = {}) {
  let t = 0;
  let turns = 0;
  const log: string[] = [];
  const w: ClockWorld = {
    now: () => t,
    free: () => Object.keys(busy).filter((id) => busy[id] <= t),
    nextMoment: () => Math.min(...Object.values(busy)),
    pass: (minutes) => { log.push(`pass ${minutes}`); t += minutes; },
    turn: async (who) => { turns += 1; busy[who] = t + lasts; log.push(`${t} ${who}`); },
    turns: () => turns,
    ...extra,
  };
  return { w, log, at: () => t };
}

describe("runOnClock: whoever is free chooses, one at a time, and when nobody is free time passes to the next moment", () => {
  it("the first of those free chooses, in the world's order, each seeing what the one before began", async () => {
    const { w, log } = world({ ann: 0, ben: 0 }, 30);
    expect(await runOnClock(w, { until: 60 })).toEqual({ turns: 4, stopped: "until" });
    expect(log).toEqual(["0 ann", "0 ben", "pass 30", "30 ann", "30 ben", "pass 30"]);
  });
  it("time passes to the moment the next person is free, and never beyond the end", async () => {
    const { w, log, at } = world({ ann: 0, ben: 45 }, 100);
    await runOnClock(w, { until: 60 });
    expect(log).toEqual(["0 ann", "pass 45", "45 ben", "pass 15"]);
    expect(at()).toBe(60);
  });
  it("stops at the most turns allowed, when someone is next free to choose", async () => {
    const { w, log } = world({ ann: 0, ben: 0 }, 30);
    expect(await runOnClock(w, { until: 600, maxTurns: 3 })).toEqual({ turns: 3, stopped: "maxTurns" });
    expect(log).toEqual(["0 ann", "0 ben", "pass 30", "30 ann"]);
  });
  it("what the world itself has due is settled before anyone chooses, at each moment before the end", async () => {
    const settled: number[] = [];
    const { w, at } = world({ ann: 0 }, 20, { settle: async () => { settled.push(at()); } });
    await runOnClock(w, { until: 40 });
    expect(settled).toEqual([0, 0, 20, 20]);
  });
});

describe("the numbers a household's choices are bounded by", () => {
  it("are as the days they were tuned on had them", () => {
    expect({ IDLE, UNREADABLE, STEP_REFUSALS, REPEAT_REFUSALS, MOST_ASKED }).toEqual({ IDLE: 10, UNREADABLE: 2, STEP_REFUSALS: 1, REPEAT_REFUSALS: 1, MOST_ASKED: 4 });
  });
  it("every request of a run has its own seed: the run's, the choice's number and the request's place in it", () => {
    expect(seedFor(1, 0, 0)).toBe(1);
    expect(seedFor(1, 3, 2)).toBe(1 + 3 * MOST_ASKED + 2);
    expect(new Set([0, 1, 2, 3].flatMap((n) => [0, 1, 2, 3].map((i) => seedFor(7, n, i)))).size).toBe(16);
  });
});
