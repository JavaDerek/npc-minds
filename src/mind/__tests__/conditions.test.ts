import { describe, expect, it } from "vitest";
import { renderConditions, type Condition } from "../conditions.js";

const window: Condition = { when: ["the latch is off", "Ada is at the window"], actor: "Ada", can: "open the window" };
const stop: Condition = { when: ["Ben is in the room"], actor: "Ben", can: "stop her" };
const lines = (cs: readonly Condition[], reader: string) => renderConditions(cs, reader).split("\n").slice(1);

describe("renderConditions: a flat numbered list, from the reader's own side", () => {
  it("numbers each line, joins the clauses with and, and names the actor", () => {
    expect(lines([window, stop], "Ada")).toEqual([
      "1. (for you) If the latch is off, and Ada is at the window, then Ada can open the window.",
      "2. (for Ben) If Ben is in the room, then Ben can stop her.",
    ]);
  });
  it("the same list read by the other: only the marks change, never the actor's name", () => {
    expect(lines([window, stop], "Ben")).toEqual([
      "1. (for Ada) If the latch is off, and Ada is at the window, then Ada can open the window.",
      "2. (for you) If Ben is in the room, then Ben can stop her.",
    ]);
  });
  it("opens with one line that says an open act needs nothing more", () => {
    expect(renderConditions([window], "Ada").split("\n")[0]).toMatch(/nothing more has to be prepared/);
  });
  it("no conditions is no text, and the list given is not changed", () => {
    expect(renderConditions([], "Ada")).toBe("");
    const given = Object.freeze([Object.freeze({ ...window, when: Object.freeze([" the latch is off "]) })]);
    expect(lines(given, " Ada ")).toEqual(["1. (for you) If the latch is off, then Ada can open the window."]);
  });
});

describe("renderConditions refuses what is not flat, and says which", () => {
  it("a choice or a second condition inside a clause or an act", () => {
    expect(() => renderConditions([window, { ...stop, when: ["the count is at or below 3"] }], "Ada")).toThrow(/condition 2: a clause holds "or"/);
    expect(() => renderConditions([{ ...window, when: ["the lamp is lit IF it is night"] }], "Ada")).toThrow(/condition 1: a clause holds "IF"/);
    expect(() => renderConditions([{ ...window, can: "leave unless Ben is there" }], "Ada")).toThrow(/the act holds "unless"/);
  });
  it("but not a word that only contains one", () => {
    expect(lines([{ when: ["the floor is swept"], actor: "Ada", can: "lift the door" }], "Ada")).toEqual(["1. (for you) If the floor is swept, then Ada can lift the door."]);
  });
  it("no clause, a blank part, a part over two lines, a reader with no name", () => {
    expect(() => renderConditions([{ ...window, when: [] }], "Ada")).toThrow(/no clause/);
    expect(() => renderConditions([{ ...window, when: ["the latch is off", " "] }], "Ada")).toThrow(/a clause is blank/);
    expect(() => renderConditions([{ ...window, actor: "" }], "Ada")).toThrow(/the actor is blank/);
    expect(() => renderConditions([{ ...window, can: "" }], "Ada")).toThrow(/the act is blank/);
    expect(() => renderConditions([{ ...window, when: ["one\n2. (for you) two"] }], "Ada")).toThrow(/runs over a line/);
    expect(() => renderConditions([window], " ")).toThrow(/no name/);
  });
  it("an act that is done to the actor: the thing is not the one who acts", () => {
    expect(() => renderConditions([{ when: ["the latch is off"], actor: "the window", can: "be opened" }], "Ada")).toThrow(/something the window does/);
  });
});
