import { AuthorTransportError, type AuthorModel } from "./author.js";

/**
 * The world author's real model (D3; Derek's follow-up, 2026-10-16): OpenAI's `gpt-5.5-2026-04-23`, a
 * dated snapshot pinned BY ID, through Chat Completions with a JSON-object response format. No
 * temperature or reasoning field is sent, so the snapshot's own defaults decide, and every world's
 * provenance records that this is what was sent.
 *
 * The key comes from `OPENAI_API_KEY` and goes nowhere but the Authorization header: never into a log,
 * a provenance file or an error message.
 */
export const AUTHOR_MODEL_ID = "gpt-5.5-2026-04-23";
export const OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions";

export function openAiKeyFromEnv(env: Readonly<Record<string, string | undefined>> = process.env): string {
  const key = env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is unset");
  return key;
}

export function openAiAuthorModel(options: { apiKey: string; model?: string; fetchFn?: typeof fetch; timeoutMs?: number }): AuthorModel {
  const fetchFn = options.fetchFn ?? fetch;
  const model = options.model ?? AUTHOR_MODEL_ID;
  const scrub = (s: string) => s.split(options.apiKey).join("[key]");
  return async (messages) => {
    const started = Date.now();
    const response = await fetchFn(OPENAI_CHAT_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${options.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ model, messages, response_format: { type: "json_object" } }),
      signal: AbortSignal.timeout(options.timeoutMs ?? 600_000),
    });
    const raw = await response.text();
    if (!response.ok) {
      // No credit, a bad key or no permission will not get better on a retry, and says nothing about
      // the problem being authored: fatal. Anything else (a rate limit, a server error) is retryable.
      let error: { type?: unknown; code?: unknown } = {};
      try {
        error = (JSON.parse(raw) as { error?: { type?: unknown; code?: unknown } }).error ?? {};
      } catch {
        // not JSON: no code to read.
      }
      const quota = response.status === 429 && (error.type === "insufficient_quota" || error.code === "credit_balance_exhausted" || error.code === "insufficient_quota");
      const fatal = response.status === 401 || response.status === 403 || quota;
      throw new AuthorTransportError(`OpenAI HTTP ${response.status}: ${scrub(raw.slice(0, 400))}`, fatal);
    }
    const d = JSON.parse(raw) as { id?: string; model?: string; choices?: { message?: { content?: string } }[]; usage?: Record<string, unknown> };
    if (d.model !== model) throw new Error(`OpenAI answered from '${String(d.model)}', not the pinned '${model}'`);
    return { text: d.choices?.[0]?.message?.content ?? "", meta: { responseModel: d.model, responseId: d.id ?? null, usage: d.usage ?? null, ms: Date.now() - started } };
  };
}
