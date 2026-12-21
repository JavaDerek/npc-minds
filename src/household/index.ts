/**
 * The household: a world that runs on a clock with many minds (docs/PLAN-2026-12-21-HOUSEHOLD.md). The general pieces a client builds
 * its day from; the world itself, and how an act is ruled and resolved in it, stay the client's.
 */
export { askAgain, type Asked, type Rule } from "./ask.js";
export { CANDIDATES, askAnswer, askChoice, otherActs } from "./choice.js";
export { chooseOverHorizon, type HorizonChoice } from "./choose.js";
export { IDLE, MOST_ASKED, REPEAT_REFUSALS, STEP_REFUSALS, UNREADABLE, runOnClock, seedFor, type ClockWorld } from "./clock.js";
export { dayMeasures, type DayMeasures } from "./measures.js";
export {
  DONE_TODAY, HEARD, MOST_OF_DAY, REMEMBERED, WEEKDAYS, clock, clockWords, dayWords, doing, doneToday, hoursWords, mostOfDay, mostOfDayLine, talkLines, talkMemory, tookWords,
  type Most,
} from "./memory.js";
export {
  LABELS, MIND_SYSTEM, NAMED_RULE, REPLY_SYSTEM, alternativesQuestion, askAgainMessages, mindMessages, onlyAStep, readAlternatives, readLabelled, readMind, readReply,
  replyMessages, sameAct, sayAgainMessages, spoken, toldMessages, toldSystem, type Answer, type Choice,
} from "./protocol.js";
export { scriptedSeat, type ScriptedSeat } from "./seat.js";
export { CONVERSATION, addressed, asks, converse, hearers, saidBefore, wordsOf, type Line } from "./talk.js";
export type { Act, Message, Reply, Seat, SeatRequest } from "./types.js";
