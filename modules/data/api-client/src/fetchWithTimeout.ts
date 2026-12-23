// Rejects when `timeoutMs` passes before the response headers arrive, and
// aborts the request so the connection is not left open. It races a timer
// instead of trusting `signal` alone: a `fetch` that ignores the signal would
// otherwise hang forever.
export const fetchWithTimeout = (
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> =>
  new Promise((resolve, reject) => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
      reject(new Error(`No response after ${timeoutMs} ms`));
    }, timeoutMs);

    try {
      fetchImpl(url, { ...init, signal: controller.signal })
        .then(resolve, reject)
        .finally(() => clearTimeout(timer));
    } catch (error) {
      // A `fetch` that throws instead of rejecting must not leave the timer.
      clearTimeout(timer);
      reject(error);
    }
  });
