import type { AuthorModel } from "./author.js";

/** A scripted author model for tests: replays its replies in order. */
export function scriptedAuthorModel(replies: readonly string[]): AuthorModel {
  const queue = [...replies];
  return async () => {
    const next = queue.shift();
    if (next === undefined) throw new Error("scripted author: script exhausted");
    return { text: next, meta: { scripted: true } };
  };
}
