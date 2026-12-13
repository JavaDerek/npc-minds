import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { PROBLEM_SETS } from "../sets.js";

/**
 * The authoring lessons ledger, `data/authoring-lessons.json`: the ONE place an authoring correction
 * lives. Five times a faulty world was fixed by a one-off note pasted to the author, and the lesson was
 * applied to that one world and never to the next. A lesson in the ledger is in the prompt every future
 * world is authored from (`prompt.ts`), changes the prompt version recorded with each world, and is
 * enforced by a validator rule or an audit checklist line -- guard tests hold all three together. A
 * re-author request may cite only ledger ids (`paste.ts`, `buildReauthorPacket`).
 */
export const LEDGER_URL = new URL("../../data/authoring-lessons.json", import.meta.url);

const enforcementSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("validator"), rule: z.string().min(1) }).strict(),
  z.object({ kind: z.literal("audit"), checklistLine: z.string().min(1) }).strict(),
]);

const lessonSchema = z
  .object({
    id: z.string().regex(/^L[1-9][0-9]*$/, "a lesson id is L<n>"),
    title: z.string().min(1),
    promptText: z.string().min(1),
    enforcement: z.array(enforcementSchema).min(1, "every lesson needs at least one enforcement entry"),
    source: z
      .object({
        set: z.enum(PROBLEM_SETS),
        problems: z.array(z.string().min(1)).min(1),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        note: z.string().min(1),
      })
      .strict(),
  })
  .strict();

const ledgerSchema = z.object({ about: z.string().min(1), lessons: z.array(lessonSchema).min(1) }).strict();

export type Ledger = z.infer<typeof ledgerSchema>;
export type Lesson = Ledger["lessons"][number];
export type Enforcement = Lesson["enforcement"][number];

export function parseLedger(input: unknown): Ledger {
  const parsed = ledgerSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`lessons: ${issue.path.join(".") || "(root)"}: ${issue.message} (enforcement, id and source are required on every lesson)`);
  }
  const seen = new Set<string>();
  for (const l of parsed.data.lessons) {
    if (seen.has(l.id)) throw new Error(`lessons: ${l.id} is declared twice`);
    seen.add(l.id);
  }
  return parsed.data;
}

export const AUTHORING_LESSONS: Ledger = parseLedger(JSON.parse(readFileSync(LEDGER_URL, "utf8")));

/** A short hash of the ledger's content (not its layout): any change to any lesson changes it. */
export function ledgerHash(ledger: Ledger): string {
  return createHash("sha256").update(JSON.stringify(ledger)).digest("hex").slice(0, 12);
}

export const lessonLine = (l: Lesson): string => `[${l.id}] ${l.title}: ${l.promptText}`;

/** The section of the author prompt the ledger contributes: every lesson, under its id. */
export function renderLessonsSection(ledger: Ledger): string {
  return `Lessons from earlier worlds. Each one was learned from a world that went wrong, and each holds for every world you write:\n${ledger.lessons.map((l) => `- ${lessonLine(l)}`).join("\n")}`;
}

/** The named lessons, in the order given; refuses an unknown id, a repeated one, or none. */
export function lessonsById(ids: readonly string[], ledger: Ledger = AUTHORING_LESSONS): Lesson[] {
  if (ids.length === 0) throw new Error("lessons: cite at least one lesson id from data/authoring-lessons.json");
  const seen = new Set<string>();
  return ids.map((id) => {
    if (seen.has(id)) throw new Error(`lessons: ${id} is cited twice`);
    seen.add(id);
    const lesson = ledger.lessons.find((l) => l.id === id);
    if (!lesson) throw new Error(`lessons: '${id}' is not in the ledger (data/authoring-lessons.json); add the lesson there first`);
    return lesson;
  });
}
