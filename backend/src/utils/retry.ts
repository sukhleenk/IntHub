import { log } from './logger';

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  factor?: number;
  onRetry?: (attempt: number, error: Error) => void;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  baseDelayMs: 1000,
  maxDelayMs: 30000,
  factor: 2,
  onRetry: () => {},
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function computeDelay(attempt: number, opts: Required<RetryOptions>): number {
  const delay = opts.baseDelayMs * Math.pow(opts.factor, attempt - 1);
  // Add jitter: ±20%
  const jitter = delay * 0.2 * (Math.random() * 2 - 1);
  return Math.min(delay + jitter, opts.maxDelayMs);
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  label: string,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: Error = new Error('Unknown error');

  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      const result = await fn();
      if (attempt > 1) {
        log('info', `[retry] ${label} succeeded on attempt ${attempt}`);
      }
      return result;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      if (attempt === opts.maxAttempts) {
        log('error', `[retry] ${label} failed after ${opts.maxAttempts} attempts`, {
          error: lastError.message,
        });
        throw lastError;
      }

      const delay = computeDelay(attempt, opts);
      log('warn', `[retry] ${label} attempt ${attempt} failed — retrying in ${Math.round(delay)}ms`, {
        error: lastError.message,
      });

      opts.onRetry(attempt, lastError);
      await sleep(delay);
    }
  }

  throw lastError;
}
