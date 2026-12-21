import { describe, expect, it } from "vitest";
import { scriptedSeat } from "../seat.js";

describe("scriptedSeat: a seat that answers from a list or a function, for tests, and records what it was asked", () => {
  const request = (content: string) => ({ messages: [{ role: "user" as const, content }] });
  it("gives the answers in order, text as it is and anything else as JSON, and throws when none is left", async () => {
    const seat = scriptedSeat(["one", { at: "sofa" }]);
    expect((await seat(request("a"))).text).toBe("one");
    expect(await seat(request("b"))).toEqual({ text: "{\"at\":\"sofa\"}", meta: { model: "scripted", promptTokens: null, completionTokens: null, ms: 0 } });
    await expect(seat(request("c"))).rejects.toThrow(/no answer left for request 3/);
    expect(seat.asked.map((r) => r.messages[0].content)).toEqual(["a", "b", "c"]);
  });
  it("or whatever a function makes of the request and its place", async () => {
    const seat = scriptedSeat((r, i) => `${r.messages[0].content}${i}`);
    expect((await seat(request("x"))).text).toBe("x0");
    expect((await seat(request("y"))).text).toBe("y1");
  });
});
