import { describe, expect, it } from "vitest";
import {
  LABELS, MIND_SYSTEM, NAMED_RULE, REPLY_SYSTEM, alternativesQuestion, askAgainMessages, mindMessages, onlyAStep, readAlternatives,
  readLabelled, readMind, readReply, replyMessages, sameAct, sayAgainMessages, toldMessages, toldSystem,
} from "../protocol.js";

describe("readLabelled: a reply is read only by its labels, each at the start of a line", () => {
  it("takes the words after each label, and a line with no label goes on the label before it", () => {
    expect(readLabelled("DO: Ann makes tea\nin the kitchen.\n\nMINUTES: 10", ["DO", "MINUTES"])).toEqual({ DO: "Ann makes tea in the kitchen.", MINUTES: "10" });
  });
  it("ignores a label that is not at the start of a line, and words before the first label", () => {
    expect(readLabelled("Well.\nI think DO: nothing\nSAY: hello", ["DO", "SAY"])).toEqual({ SAY: "hello" });
  });
});

describe("readMind: the choice, by WANT, DO, FOR, STEP, MINUTES, SAY and TO", () => {
  const full = "WANT: I want tea.\nDO: Ann makes tea in the kitchen.\nFOR: \"a hot drink.\"\nSTEP: no\nMINUTES: 10\nSAY: \"Tea, anyone?\"\nTO: Ben";
  it("reads a whole reply", () => {
    expect(readMind(full)).toEqual({ want: "I want tea.", do: "Ann makes tea in the kitchen.", minutes: 10, say: "Tea, anyone?", to: "Ben", for: "a hot drink" });
    expect(LABELS).toEqual(["WANT", "DO", "FOR", "STEP", "MINUTES", "SAY", "TO"]);
  });
  it("is null with no DO line or no whole number of minutes over nothing", () => {
    expect(readMind("WANT: tea\nMINUTES: 10")).toBeNull();
    expect(readMind("DO: Ann makes tea.\nMINUTES: soon")).toBeNull();
    expect(readMind("DO: Ann makes tea.\nMINUTES: 0")).toBeNull();
  });
  it("says nothing with no SAY line, and then has no TO; STEP yes marks a step", () => {
    expect(readMind("DO: Ann walks to the kitchen.\nSTEP: Yes.\nMINUTES: 2\nTO: Ben")).toEqual({ want: "", do: "Ann walks to the kitchen.", minutes: 2, say: null, step: true });
  });
});

describe("onlyAStep: by the mind's own closed answers, nothing read from its sentences", () => {
  it("is a step when STEP was yes or the minutes are fewer than the shortest act", () => {
    expect(onlyAStep({ step: true, minutes: 30 }, 5)).toBe(true);
    expect(onlyAStep({ minutes: 4 }, 5)).toBe(true);
    expect(onlyAStep({ minutes: 5 }, 5)).toBe(false);
  });
});

describe("the messages of a choice, and of asking again", () => {
  it("a choice is the system text and the observation; with something named, the rule to meet it is added before the lines", () => {
    expect(mindMessages("OBS")).toEqual([{ role: "system", content: MIND_SYSTEM }, { role: "user", content: "OBS" }]);
    const named = mindMessages("OBS", { named: true })[0].content;
    expect(named).toContain(`\n\n${NAMED_RULE}\n\nAnswer with these lines`);
    expect(named.replace(`${NAMED_RULE}\n\n`, "")).toBe(MIND_SYSTEM);
  });
  it("after a step, the choice as asked, the reply, and what was wrong with it", () => {
    const again = askAgainMessages("OBS", "REPLY", { step: true, minutes: 30, for: "breakfast" }, 5);
    expect(again.slice(0, 2)).toEqual(mindMessages("OBS"));
    expect(again[2]).toEqual({ role: "assistant", content: "REPLY" });
    expect(again[3].content).toMatch(/^That is only a step on the way to "breakfast", and a step is not taken as an act\. Answer again with the same lines\./);
    expect(askAgainMessages("OBS", "REPLY", { minutes: 1 }, 5)[3].content).toMatch(/^You gave it 1 minute\. An act is 5 minutes or more, so that is only a step\. /);
    expect(askAgainMessages("OBS", "REPLY", { minutes: 3 }, 5, { named: true })[0].content).toContain(NAMED_RULE);
  });
  it("after a line said before, the request as it was, the reply, and when it was said", () => {
    const first = mindMessages("OBS");
    const again = sayAgainMessages(first, "REPLY", { start: 485 }, (minute) => `<${minute}>`);
    expect(again.slice(0, 2)).toEqual(first);
    expect(again.slice(2)).toEqual([{ role: "assistant", content: "REPLY" }, { role: "user", content: "You said exactly that at <485>, and it was heard. Answer again with the same lines: say something else, or leave SAY out." }]);
  });
});

describe("answering at once: SAY, TO and STOP", () => {
  it("the messages are the observation, what they are doing and what was said to them", () => {
    expect(replyMessages("OBS", { doing: "Ben reads.", speaker: "Ann", say: "Tea?" })).toEqual([
      { role: "system", content: REPLY_SYSTEM },
      { role: "user", content: "OBS\n\nYou are in the middle of this: Ben reads.\n\nAnn has just said to you: \"Tea?\"" },
    ]);
  });
  it("reads a line and whether they stop; nothing said is null, and neither label is unreadable", () => {
    expect(readReply("SAY: \"Yes please.\"\nTO: Ann\nSTOP: no")).toEqual({ say: "Yes please.", to: "Ann", stop: false });
    expect(readReply("SAY: (nothing)\nTO: Ann\nSTOP: yes")).toEqual({ say: null, stop: true });
    expect(readReply("STOP: no")).toEqual({ say: null, stop: false });
    expect(readReply("I carry on.")).toBeNull();
  });
  it("being told of something else is the same seat with what just happened in place of being spoken to", () => {
    const system = toldSystem("and you have just heard the kettle boil.");
    expect(system).toBe(REPLY_SYSTEM.replace("and someone has just spoken to you.", "and you have just heard the kettle boil."));
    expect(system).not.toBe(REPLY_SYSTEM);
    expect(toldMessages(system, "OBS", { doing: "Ben reads.", sentence: "The kettle has boiled." })).toEqual([
      { role: "system", content: system },
      { role: "user", content: "OBS\n\nYou are in the middle of this: Ben reads.\n\nThe kettle has boiled." },
    ]);
  });
});

describe("the other acts a mind could take instead", () => {
  it("asks for one other thing, or up to n", () => {
    expect(alternativesQuestion(1)).toMatch(/^Do not choose yet\. Name one other thing you could do now instead/);
    expect(alternativesQuestion(2, { afterFor: "STEP: yes or no." })).toContain("FOR: what it is for, in a few words.\nSTEP: yes or no.\nMINUTES:");
    expect(alternativesQuestion(2)).not.toContain("STEP");
    expect(alternativesQuestion(2)).toMatch(/^Do not choose yet\. Name up to 2 other things you could do now instead/);
  });
  it("reads each act from its DO line on, as a choice is read, with no want; an act that cannot be read is dropped", () => {
    expect(readAlternatives("Here:\nDO: Ann reads on the sofa.\nFOR: a rest\nMINUTES: 30\nDO: Ann naps.\nDO: Ann bakes in the kitchen.\nMINUTES: 60\nSAY: Cake later!\nTO: everyone")).toEqual([
      { want: "", do: "Ann reads on the sofa.", minutes: 30, say: null, for: "a rest" },
      { want: "", do: "Ann bakes in the kitchen.", minutes: 60, say: "Cake later!", to: "everyone" },
    ]);
  });
  it("two acts are the same when their words are, whatever the case and the marks", () => {
    expect(sameAct({ do: "Ann reads, on the sofa." }, { do: "ann reads on the  sofa" })).toBe(true);
    expect(sameAct({ do: "Ann reads." }, { do: "Ann naps." })).toBe(false);
  });
});
