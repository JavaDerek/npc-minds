import { describe, expect, it } from "vitest";
import { chooseOverHorizon } from "../choose.js";

/** A world of one number, `fed`, that falls by one a minute; an act of `gain` a minute for its minutes raises it. Probes are rolled back by hand. */
function world() {
  const s = { t: 0, fed: 100, acting: null as null | { until: number; gain: number } };
  const probe = <R>(fn: () => R): R => { const kept = JSON.stringify(s); try { return fn(); } finally { Object.assign(s, JSON.parse(kept)); } };
  return {
    s, probe,
    begin: (c: { minutes: number; gain: number; taken?: boolean }) => { if (c.taken) return { refused: "taken", end: s.t }; s.acting = { until: s.t + c.minutes, gain: c.gain }; return { end: s.t + c.minutes }; },
    liveTo: (end: number) => { for (; s.t < end; s.t += 1) s.fed += s.acting && s.t < s.acting.until ? s.acting.gain : -1; },
    stakes: () => [{ value: s.fed, min: 0 }],
  };
}

describe("chooseOverHorizon: every candidate is lived to one horizon in a probe, and worth what it leaves less what holding back would", () => {
  it("compares all over the longest of them, so a short act is not flattered by ending early", () => {
    const w = world();
    const out = chooseOverHorizon({ now: 0, candidates: [{ minutes: 10, gain: 5 }, { minutes: 60, gain: 2 }], begin: w.begin, liveTo: w.liveTo, stakes: w.stakes, probe: w.probe });
    expect(out.horizon).toBe(60);
    expect(out.values).toHaveLength(3);
    expect(out.values[2]).toBe(0);
    expect(out.values[1]).toBeGreaterThan(out.values[0] as number);
    expect(out).toMatchObject({ picked: 1, held: false });
    expect(w.s).toEqual({ t: 0, fed: 100, acting: null });
  });
  it("a candidate that is refused has no worth and loses to any that began; with every one refused nothing moved a stake, so the mind's own stands", () => {
    const w = world();
    const out = chooseOverHorizon({ now: 0, candidates: [{ minutes: 10, gain: 5, taken: true }, { minutes: 20, gain: 1 }], begin: w.begin, liveTo: w.liveTo, stakes: w.stakes, probe: w.probe });
    expect(out.values[0]).toBeNull();
    expect(out).toMatchObject({ picked: 1, held: false, horizon: 20 });
    const none = chooseOverHorizon({ now: 0, candidates: [{ minutes: 10, gain: 5, taken: true }], begin: w.begin, liveTo: w.liveTo, stakes: w.stakes, probe: w.probe });
    expect(none).toMatchObject({ picked: 0, held: false, horizon: 5, values: [null, 0] });
  });
  it("holds back when nothing leaves them better off, and takes the mind's own, the first, when nothing moves any stake", () => {
    const w = world();
    expect(chooseOverHorizon({ now: 0, candidates: [{ minutes: 10, gain: -3 }], begin: w.begin, liveTo: w.liveTo, stakes: w.stakes, probe: w.probe })).toMatchObject({ picked: 1, held: true });
    expect(chooseOverHorizon({ now: 0, candidates: [{ minutes: 10, gain: -1 }, { minutes: 10, gain: -1 }], begin: w.begin, liveTo: w.liveTo, stakes: w.stakes, probe: w.probe })).toMatchObject({ picked: 0, held: false, values: [0, 0, 0] });
  });
  it("rounds each worth to a thousandth", () => {
    const w = world();
    const out = chooseOverHorizon({ now: 0, candidates: [{ minutes: 7, gain: 3 }], begin: w.begin, liveTo: w.liveTo, stakes: w.stakes, probe: w.probe });
    expect(out.values[0]).toBe(Math.round((out.values[0] as number) * 1000) / 1000);
  });
});
