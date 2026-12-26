import { beforeAll, describe, expect, it } from "vitest";
import { getDatabase, initializeSchema } from "run-dmcp";
import { chooseAmong, probe, probeSync, relativeTo, touched, worthOf, type Stake } from "../choice.js";
import * as entry from "../../index.js";
import type { Stake as EntryStake } from "../../index.js";

beforeAll(() => {
  initializeSchema();
  getDatabase().exec("CREATE TABLE IF NOT EXISTS choice_probe_test (n INTEGER)");
});

const rows = () => (getDatabase().prepare("SELECT n FROM choice_probe_test ORDER BY n").all() as { n: number }[]).map((r) => r.n);
const write = (n: number) => getDatabase().prepare("INSERT INTO choice_probe_test (n) VALUES (?)").run(n);

describe("worthOf: a concave worth over stakes, each with a weight", () => {
  it("is the sum of the log of one more than each value above its minimum", () => {
    expect(worthOf([])).toBe(0);
    expect(worthOf([{ value: 2, min: 0 }])).toBeCloseTo(Math.log(3));
    expect(worthOf([{ value: 8, min: 0 }, { value: 8, min: 0 }])).toBeCloseTo(2 * Math.log(9));
    expect(worthOf([{ value: 7, min: 5 }])).toBeCloseTo(Math.log(3));
  });
  it("the same gain is worth more to a stake nearer its minimum", () => {
    const gain = (from: number) => worthOf([{ value: from + 3, min: 0 }]) - worthOf([{ value: from, min: 0 }]);
    expect(gain(2)).toBeGreaterThan(gain(8));
    expect(gain(0)).toBeGreaterThan(gain(2));
  });
  it("a weight scales its stake, and no weight is one", () => {
    expect(worthOf([{ value: 2, min: 0, weight: 1 }])).toBeCloseTo(worthOf([{ value: 2, min: 0 }]));
    expect(worthOf([{ value: 2, min: 0, weight: 0.5 }])).toBeCloseTo(0.5 * Math.log(3));
    expect(worthOf([{ value: 2, min: 0, weight: 0 }, { value: 4, min: 0, weight: 2 }])).toBeCloseTo(2 * Math.log(5));
  });
  it("a value below its minimum counts as at it, so the log never sees a negative", () => {
    expect(worthOf([{ value: -3, min: 0 }])).toBe(0);
    expect(worthOf([{ value: 1, min: 5, weight: 3 }])).toBe(0);
  });
});

describe("touched: whether any stake moved", () => {
  const a: Stake[] = [{ value: 2, min: 0 }, { value: 5, min: 0 }];
  it("is false when every value is as it was, whatever else differs", () => {
    expect(touched(a, [{ value: 2, min: 0 }, { value: 5, min: 1, weight: 2 }])).toBe(false);
    expect(touched([], [])).toBe(false);
  });
  it("is true when one value differs, compared place by place", () => {
    expect(touched(a, [{ value: 2, min: 0 }, { value: 4, min: 0 }])).toBe(true);
    expect(touched(a, [{ value: 5, min: 0 }, { value: 2, min: 0 }])).toBe(true);
  });
  it("refuses lists of different lengths", () => {
    expect(() => touched(a, [{ value: 2, min: 0 }])).toThrow(/length/);
  });
});

describe("chooseAmong: the best past the margin, or holding back, the last", () => {
  it("with nothing touched, the mind's own", () => {
    expect(chooseAmong([0, 0, 0], 0.4, false)).toBe(0);
  });
  it("otherwise the best past the margin, or holding back", () => {
    expect(chooseAmong([0, 0, 0], 0)).toBe(2);
    expect(chooseAmong([0, 0, 0], 0, true)).toBe(2);
    expect(chooseAmong([0.3, 0.5, 0], 0.4, true)).toBe(1);
    expect(chooseAmong([0.3, 0.2, 0], 0.4, true)).toBe(2);
  });
  it("ties go to the earlier, and a candidate that could not be ruled is never chosen", () => {
    expect(chooseAmong([0.5, 0.5, 0], 0)).toBe(0);
    expect(chooseAmong([null, 0.5, 0], 0)).toBe(1);
    expect(chooseAmong([null, null, 0], 0)).toBe(2);
    expect(chooseAmong([0], 0)).toBe(0);
  });
});

describe("relativeTo: each worth less the worth of holding back, which becomes the last, at nothing", () => {
  it("subtracts holding back from each worth, keeps what could not be ruled, and appends holding back as 0", () => {
    expect(relativeTo(2, [3, null, 1.5])).toEqual([1, null, -0.5, 0]);
    expect(relativeTo(2, [])).toEqual([0]);
  });
  it("feeds chooseAmong unchanged", () => {
    expect(chooseAmong(relativeTo(2, [2.3, 2.6]), 0.4)).toBe(1);
    expect(chooseAmong(relativeTo(2, [2.3, 1]), 0.4)).toBe(2);
  });
});

describe("probe and probeSync: ask the real rules, then take the answer back", () => {
  it("probeSync returns what was seen inside and takes back the write", () => {
    write(1);
    const seen = probeSync(() => {
      write(2);
      return rows();
    });
    expect(seen).toEqual([1, 2]);
    expect(rows()).toEqual([1]);
  });
  it("probeSync takes back the write when the function throws, and the error is the function's", () => {
    expect(() =>
      probeSync(() => {
        write(3);
        throw new Error("no such act");
      }),
    ).toThrow("no such act");
    expect(rows()).toEqual([1]);
  });
  it("probe does the same across an await, for a function that returns a promise or a plain value", async () => {
    const seen = await probe(async () => {
      write(4);
      await Promise.resolve();
      return rows();
    });
    expect(seen).toEqual([1, 4]);
    expect(await probe(() => (write(5), rows().length))).toBe(2);
    await expect(probe(async () => { write(6); throw new Error("refused"); })).rejects.toThrow("refused");
    expect(rows()).toEqual([1]);
  });
  it("one inside the other: the inner takes back only its own write, the outer the rest", async () => {
    const seen = await probe(async () => {
      write(7);
      const inner = probeSync(() => (write(8), rows()));
      return { inner, after: rows() };
    });
    expect(seen).toEqual({ inner: [1, 7, 8], after: [1, 7] });
    expect(rows()).toEqual([1]);
  });
});

describe("the public entry", () => {
  it("exports exactly the generic choice and the texts a client needs", () => {
    expect(Object.keys(entry).sort()).toEqual(["ALTERNATIVES_QUESTION", "DECIDE_VERSION", "HELD_BACK", "chooseAmong", "didThis", "household", "probe", "probeSync", "relativeTo", "renderConditions", "touched", "worthOf"]);
    const s: EntryStake = { value: 1, min: 0, weight: 2 };
    expect(entry.worthOf([s])).toBeCloseTo(2 * Math.log(2));
    expect(entry.chooseAmong).toBe(chooseAmong);
  });
  it("and the household's pieces under one name, exactly these", () => {
    expect(Object.keys(entry.household).sort()).toEqual([
      "CANDIDATES", "CONVERSATION", "DONE_TODAY", "HEARD", "IDLE", "LABELS", "MIND_SYSTEM", "MOST_ASKED", "MOST_OF_DAY", "NAMED_RULE", "REMEMBERED", "REPEAT_REFUSALS", "REPLY_SYSTEM",
      "STEP_REFUSALS", "UNREADABLE", "WEEKDAYS", "addressed", "alternativesQuestion", "askAgain", "askAgainMessages", "askAnswer", "askChoice", "asks", "chooseOverHorizon", "clock",
      "clockWords", "converse", "dayMeasures", "dayWords", "doing", "doneToday", "hearers", "hoursWords", "mindMessages", "mostOfDay", "mostOfDayLine", "onlyAStep", "otherActs",
      "readAlternatives", "readLabelled", "readMind", "readReply", "replyMessages", "runOnClock", "saidBefore", "sameAct", "sayAgainMessages", "scriptedSeat", "seedFor", "spoken",
      "talkLines", "talkMemory", "toldMessages", "toldSystem", "tookWords", "wordsOf",
    ]);
  });
});
