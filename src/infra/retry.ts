/**
 * Transport failures are the harness's, never the NPC's (owner, 2026-10-17, after run 1: 22 NPC turns
 * failed with "fetch failed" and each was scored as a malformed reply that spent a step). Any chair's
 * call -- the NPC, the referee, a confirmation -- that fails to deliver a reply (a network error, a
 * timeout, an HTTP 5xx, a CLI that crashed or exited non-zero) is retried with backoff: 5 tries over
 * about two minutes. Exhausted, it becomes an `InfraError`, which aborts the PROBLEM as `infra-error`;
 * it never spends a step and is never read as a reply. A reply that WAS delivered but is malformed is
 * not this: it still spends a step, as before.
 */
export const RETRY_DELAYS_MS: readonly number[] = [10_000, 20_000, 30_000, 60_000];

/**
 * H: a HARD timeout on every chair call, counted as a transport failure so it retries (2026-10-17: a hung
 * NPC request -- no response, no error -- waited over ten minutes). About 5x the p99 of runs 1 and 2:
 * NPC calls p50 2.6 s, p99 8.0 s, max 16.3 s over 648 calls; referee calls p50 7.0 s, p99 16.0 s, max
 * 30.4 s over 627. A confirmation is a referee call. Raced in code, so it holds even for a call that
 * ignores its own abort signal.
 */
export const NPC_TIMEOUT_MS = 40_000;
export const REFEREE_TIMEOUT_MS = 80_000;

/** A failed call. `retryable` false (a 4xx, a pinned model mismatch) is not worth a retry. Anything else
 *  a transport throws (a fetch TypeError, an abort) counts as retryable. */
export class TransportError extends Error {
  constructor(
    message: string,
    public readonly retryable: boolean
  ) {
    super(message);
    this.name = "TransportError";
  }
}

export type Chair = "npc" | "referee" | "confirm";

export class InfraError extends Error {
  constructor(
    public readonly chair: Chair | string,
    public readonly tries: number,
    public readonly lastError: string
  ) {
    super(`infra-error: the ${chair} call failed ${tries} time(s); last: ${lastError}`);
    this.name = "InfraError";
  }
}

export interface RetryEvent {
  chair: string;
  attempt: number;
  error: string;
  waitMs: number;
  at: string;
}

export interface RetryOptions {
  delays?: readonly number[];
  sleep?: (ms: number) => Promise<void>;
  now?: () => string;
  onRetry?: (e: RetryEvent) => void;
  /** H: each try fails as a retryable transport failure if it has not settled by then. */
  timeoutMs?: number;
}

function withTimeout<T>(chair: string, call: () => Promise<T>, ms: number | undefined): Promise<T> {
  if (!ms) return call();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TransportError(`${chair} call timed out after ${ms} ms`, true)), ms);
  });
  return Promise.race([call(), timeout]).finally(() => clearTimeout(timer));
}

const describe = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e));

export async function withRetry<T>(chair: string, call: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const delays = options.delays ?? RETRY_DELAYS_MS;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = options.now ?? (() => new Date().toISOString());
  for (let attempt = 1; ; attempt++) {
    try {
      return await withTimeout(chair, call, options.timeoutMs);
    } catch (e) {
      if (e instanceof InfraError) throw e;
      const error = describe(e);
      const retryable = !(e instanceof TransportError) || e.retryable;
      if (!retryable || attempt > delays.length) throw new InfraError(chair, attempt, error);
      const waitMs = delays[attempt - 1];
      options.onRetry?.({ chair, attempt, error, waitMs, at: now() });
      await sleep(waitMs);
    }
  }
}

/** A model function, retried. */
export function retrying<A extends unknown[], R>(chair: string, fn: (...args: A) => Promise<R>, options: RetryOptions = {}): (...args: A) => Promise<R> {
  return (...args: A) => withRetry(chair, () => fn(...args), options);
}
