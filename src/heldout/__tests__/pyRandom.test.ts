import { describe, expect, it } from "vitest";
import { PyRandom } from "../pyRandom.js";

// Reference values printed by CPython 3.14's `random` module (`python3 -I -c ...`), so the screen's
// `random.Random(SEED).sample(...)` can be reproduced exactly in TypeScript without running Python
// in this repository.
describe("PyRandom -- CPython's Mersenne Twister, seeded from an int", () => {
  it("matches getrandbits(32) for a one-word seed", () => {
    const r = new PyRandom(20261015);
    expect([1, 2, 3, 4, 5].map(() => r.getrandbits(32))).toEqual([3927071824, 907289777, 852285590, 1890913995, 2065793580]);
  });

  it("matches getrandbits(32) for seed 0 and for a two-word seed", () => {
    const zero = new PyRandom(0);
    expect([1, 2, 3].map(() => zero.getrandbits(32))).toEqual([3626764237, 1654615998, 3255389356]);
    const wide = new PyRandom(2 ** 40 + 7);
    expect([1, 2, 3].map(() => wide.getrandbits(32))).toEqual([2635837658, 3209733218, 3500038837]);
  });

  it("matches sample() on the set-tracking branch (population larger than the pool threshold)", () => {
    const r = new PyRandom(20261015);
    const population = Array.from({ length: 1000 }, (_, i) => i);
    expect(r.sample(population, 24)).toEqual([936, 216, 203, 450, 492, 10, 839, 843, 41, 30, 624, 198, 537, 847, 432, 908, 405, 586, 668, 705, 813, 646, 922, 402]);
  });

  it("matches sample() on the pool branch (small population)", () => {
    const r = new PyRandom(20261015);
    expect(r.sample(Array.from({ length: 30 }, (_, i) => i), 8)).toEqual([29, 6, 28, 14, 15, 0, 1, 24]);
    const s = new PyRandom(1);
    expect(s.sample(Array.from({ length: 50 }, (_, i) => i), 20)).toEqual([8, 36, 4, 16, 7, 31, 28, 30, 41, 24, 13, 6, 44, 1, 40, 27, 0, 43, 17, 23]);
  });

  it("refuses a sample larger than its population, as CPython does", () => {
    expect(() => new PyRandom(1).sample([1, 2], 3)).toThrow(/larger than population/);
  });
});
