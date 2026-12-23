/** Model of submitToken in problemUtility.js: ask, and if the judge is not finished, wait and ask again. */
export interface Polling {
  /** How long the judge needs. */
  busyMs: number;
  /** One request to the judge and its answer. */
  roundTripMs: number;
  /** How long the code really waits between two requests. */
  waitMs: number;
}

export interface PollingResult {
  /** When each status request was sent. */
  sentAt: number[];
  /** When the last answer, the one with the results, arrived. */
  finishedAt: number;
}

export function poll({ busyMs, roundTripMs, waitMs }: Polling): PollingResult {
  const sentAt: number[] = [];
  let now = 0;
  while (true) {
    sentAt.push(now);
    now += roundTripMs;
    if (now >= busyMs) return { sentAt, finishedAt: now };
    now += waitMs;
  }
}
