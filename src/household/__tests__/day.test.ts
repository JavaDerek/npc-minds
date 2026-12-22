/**
 * A scripted morning for two, with no model and no engine: the general pieces used together as a client uses them (the clock's loop, a
 * choice asked again, a line answered at once, what is remembered, the measures). The world here is the least that will do, held in
 * plain values; a real client keeps its world in the engine and hands these pieces only records.
 */
import { describe, expect, it } from "vitest";
import {
  IDLE, askAnswer, askChoice, otherActs, clock, converse, dayMeasures, doing, hearers, replyMessages, readReply, runOnClock, scriptedSeat, seedFor, talkLines, type Act, type ClockWorld,
} from "../index.js";

const SHORTEST = 5;
const people = [{ id: "ann", name: "Ann" }, { id: "ben", name: "Ben" }];
const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? id;

async function morning(answers: string[]) {
  const mind = scriptedSeat(answers);
  const acts: Act[] = [];
  const busy: Record<string, number> = { ann: 0, ben: 0 };
  const observations: string[] = [];
  let t = 0;
  let n = 0;
  let turns = 0;
  const observe = (who: string) => [`You are ${nameOf(who)}, in the kitchen. It is ${clock(t)}.`, ...talkLines(acts, who, { room: "kitchen", nameOf, others: people.length - 1 })].join("\n");
  const here = () => people.map((p) => ({ ...p, room: "kitchen" }));
  const answering = async (id: string, line: Act): Promise<Act> => {
    const mine = doing(acts, id, t) ?? undefined;
    const asked = await askAnswer({
      mind, messages: replyMessages(observe(id), { doing: mine?.do ?? "", speaker: nameOf(line.who), say: line.say ?? "" }), acts, who: id, read: readReply, clock,
      seedOf: (i) => seedFor(1, n + 1, i),
    });
    n += 1;
    turns += 1;
    const said: Act = { n, who: id, start: t, end: t, line: true, room: "kitchen", say: asked.read?.say ?? null, ...(asked.read?.say ? { to: hearers(here(), id, asked.read.to) } : {}), ...(asked.read?.stop ? { stops: mine?.n ?? null } : {}), answers: line.n };
    if (asked.read?.stop && mine) { mine.end = t; busy[id] = t; }
    acts.push(said);
    return said;
  };
  const world: ClockWorld = {
    now: () => t,
    free: () => people.map((p) => p.id).filter((id) => busy[id] <= t),
    nextMoment: () => Math.min(...Object.values(busy)),
    pass: (minutes) => { t += minutes; },
    turns: () => turns,
    turn: async (who) => {
      const observation = observe(who);
      observations.push(observation);
      const asked = await askChoice({ mind, observation, acts, who, shortest: SHORTEST, clock, seedOf: (i) => seedFor(1, n, i) });
      n += 1;
      turns += 1;
      const chosen = asked.read;
      const minutes = chosen ? chosen.minutes : IDLE;
      const act: Act = chosen
        ? { n, who, start: t, end: t + minutes, room: "kitchen", do: chosen.do, motion: "stand", say: chosen.say, ...(chosen.say ? { to: hearers(here(), who, chosen.to) } : {}) }
        : { n, who, start: t, end: t + minutes, room: "kitchen", do: "", unreadable: true };
      acts.push(act);
      busy[who] = t + minutes;
      if (act.say) await converse(act, { canAnswer: (id) => busy[id] > t, answer: answering, stop: () => false });
    },
  };
  const ran = await runOnClock(world, { until: 60 });
  return { ran, acts, mind, observations };
}

describe("a scripted morning in a household of two", () => {
  const answers = [
    "WANT: Tea.\nDO: Ann walks to the kettle.\nFOR: breakfast\nSTEP: yes\nMINUTES: 2",
    "WANT: Breakfast.\nDO: Ann makes breakfast at the counter.\nFOR: breakfast\nSTEP: no\nMINUTES: 30\nSAY: Tea, Ben?\nTO: Ben",
    "WANT: The news.\nDO: Ben reads the paper at the table.\nFOR: the news\nSTEP: no\nMINUTES: 60\nSAY: Yes please.\nTO: Ann",
    "WANT: To tidy.\nDO: Ann washes up at the sink.\nFOR: a clean kitchen\nSTEP: no\nMINUTES: 20\nSAY: Tea, Ben?\nTO: Ben",
    "WANT: To tidy.\nDO: Ann washes up at the sink.\nFOR: a clean kitchen\nSTEP: no\nMINUTES: 20\nSAY: Pass your cup?\nTO: Ben",
    "SAY: Here you are.\nTO: Ann\nSTOP: no",
    "I do not know.",
    "Still nothing.",
  ];

  it("each chooses when free, a step and a line said before are each asked for again once, and a reply read by no label leaves them idle", async () => {
    const { ran, acts, mind } = await morning(answers);
    expect(ran).toEqual({ turns: 5, stopped: "until" });
    expect(acts.map((a) => [a.who, a.start, a.end, a.line ? "line" : a.unreadable ? "unreadable" : a.do])).toEqual([
      ["ann", 0, 30, "Ann makes breakfast at the counter."],
      ["ben", 0, 60, "Ben reads the paper at the table."],
      ["ann", 30, 50, "Ann washes up at the sink."],
      ["ben", 30, 30, "line"],
      ["ann", 50, 60, "unreadable"],
    ]);
    expect(mind.asked).toHaveLength(answers.length);
    expect(mind.asked[1].messages.at(-1)?.content).toMatch(/^That is only a step on the way to "breakfast"/);
    expect(mind.asked[4].messages.at(-1)?.content).toMatch(/^You said exactly that at 00:00, and it was heard\./);
    expect(mind.asked[5].messages.at(-1)?.content).toMatch(/You are in the middle of this: Ben reads the paper at the table\.\n\nAnn has just said to you: "Pass your cup\?"$/);
    expect(mind.asked.slice(0, 3).map((r) => r.seed)).toEqual([1, 2, 5]);
  });

  it("someone free when spoken to hears the line as they choose, and each is told what was said where they were", async () => {
    const { observations, acts } = await morning(answers);
    expect(acts[0].to).toEqual(["ben"]);
    expect(observations[1]).toContain("Said in this room since you last chose:\n  Ann, at 00:00: \"Tea, Ben?\"");
    expect(observations[2]).toContain("What you said before now, and what the others said where you were, the latest last:\n  You, at 00:00: \"Tea, Ben?\"");
    expect(observations[2]).toContain("  Ben, at 00:00: \"Yes please.\"");
    expect(observations[3]).toContain("  Ben, at 00:30: \"Here you are.\"");
  });

  it("the day is judged by counts from its records", async () => {
    const { acts } = await morning(answers);
    expect(dayMeasures(acts)).toEqual({ acts: 4, unreadable: 1, refused: 0, cutShort: 0, began: 3, said: 3, lines: { asked: 1, said: 1, stopped: 0 }, repeated: 0 });
  });

  it("someone who stops to answer is free at once and chooses next", async () => {
    const stopping = [...answers.slice(0, 5), "SAY: I will wash it myself.\nTO: Ann\nSTOP: yes", "WANT: A clean cup.\nDO: Ben washes his cup at the sink.\nFOR: helping\nSTEP: no\nMINUTES: 30", "?", "?"];
    const { acts } = await morning(stopping);
    expect(acts.filter((a) => a.who === "ben").map((a) => [a.start, a.end, a.line ? "line" : a.do])).toEqual([[0, 30, "Ben reads the paper at the table."], [30, 30, "line"], [30, 60, "Ben washes his cup at the sink."]]);
    expect(dayMeasures(acts).lines).toEqual({ asked: 1, said: 1, stopped: 1 });
  });
});

describe("a choice asked again after a line said before, counting only from a minute (days in a client's memory)", () => {
  const said = "WANT: Company.\nDO: Ann sits in the hall.\nFOR: company\nSTEP: no\nMINUTES: 30\nSAY: Good morning\nTO: everyone";
  const asking = (since?: number) => {
    const mind = scriptedSeat([said, said]);
    const acts: Act[] = [{ n: 1, who: "ann", start: 10, end: 20, room: "hall", do: "x", motion: "stand", say: "Good morning" }];
    return askChoice({ mind, observation: "It is morning.", acts, who: "ann", since, shortest: SHORTEST, clock, seedOf: (i) => seedFor(1, 1, i) });
  };
  it("refuses the line once when it was said since, and not when it was said on an earlier day", async () => {
    expect((await asking()).replies).toHaveLength(2);
    expect((await asking(0)).replies).toHaveLength(2);
    expect((await asking(1440)).replies).toHaveLength(1);
  });
});

describe("the other acts a mind could take, with a line a client adds to the question after FOR", () => {
  it("asks the question as it was, or with the line where one is given", async () => {
    const said = "WANT: Tea.\nDO: Ann makes tea at the counter.\nFOR: tea\nSTEP: no\nMINUTES: 10";
    const run = async (afterFor?: string) => {
      const mind = scriptedSeat([said, "DO: Ann reads in the hall.\nFOR: a book\nMINUTES: 30"]);
      const asked = await askChoice({ mind, observation: "It is morning.", acts: [], who: "ann", shortest: SHORTEST, clock, seedOf: (i) => seedFor(1, 1, i) });
      const more = await otherActs({ mind, asked, acts: [], who: "ann", shortest: SHORTEST, afterFor, seed: 1 });
      return { options: more.options.length, question: mind.asked.at(-1)!.messages.at(-1)!.content };
    };
    const plain = await run();
    const stepped = await run("STEP: yes or no.");
    expect(plain.options).toBe(2);
    expect(plain.question).not.toContain("STEP");
    expect(stepped.question).toContain("FOR: what it is for, in a few words.\nSTEP: yes or no.\nMINUTES:");
  });
});
