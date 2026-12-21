import type { Reply, Seat, SeatRequest } from "./types.js";

/** A scripted seat: it also keeps every request it was asked, in order. */
export type ScriptedSeat = Seat & { asked: SeatRequest[] };

/**
 * A seat that gives the answers of a list in order, or whatever a function makes of the request and its place (0 first): text as it is,
 * anything else as JSON. For tests, none of which asks a model. It throws when the list has no answer left.
 */
export function scriptedSeat(answers: readonly unknown[] | ((request: SeatRequest, index: number) => unknown)): ScriptedSeat {
  const asked: SeatRequest[] = [];
  let i = 0;
  const seat = async (request: SeatRequest): Promise<Reply> => {
    asked.push(request);
    const answer = typeof answers === "function" ? answers(request, asked.length - 1) : answers[i++];
    if (answer === undefined) throw new Error(`scripted seat: no answer left for request ${asked.length}`);
    return { text: typeof answer === "string" ? answer : JSON.stringify(answer), meta: { model: "scripted", promptTokens: null, completionTokens: null, ms: 0 } };
  };
  return Object.assign(seat, { asked });
}
