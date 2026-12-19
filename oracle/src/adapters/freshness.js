import { adapterMetrics, ERROR_CLASS } from "./metrics.js";

const DEFAULT_MAX_AGE_MS = 10 * 60 * 1000;
// Tolerated clock drift between a provider and this host (for example NTP skew),
// so a response stamped slightly in the future is not rejected as invalid.
const DEFAULT_MAX_FUTURE_SKEW_MS = 5_000;

function getTimestamp(response) {
  const value = response?.last_updated ?? response?.timestamp;

  if (value instanceof Date) {
    return value.getTime();
  }

  if (typeof value === "number" || (typeof value === "string" && /^\d+(\.\d+)?$/.test(value))) {
    const numericValue = Number(value);
    return numericValue < 1e12 ? numericValue * 1000 : numericValue;
  }

  return Date.parse(value);
}

/**
 * True when the response timestamp is no older than `maxAgeMs` and no further
 * ahead of `now` than `maxFutureSkewMs`. `onFuture(skewMs)` is called whenever
 * the timestamp is ahead of the local clock, even if within the tolerance.
 */
export function isFresh(
  response,
  now,
  maxAgeMs,
  maxFutureSkewMs = DEFAULT_MAX_FUTURE_SKEW_MS,
  onFuture,
) {
  const timestamp = getTimestamp(response);
  const age = now - timestamp;

  if (Number.isFinite(timestamp) && age < 0) {
    onFuture?.(-age);
  }
  return Number.isFinite(timestamp) && age >= -maxFutureSkewMs && age < maxAgeMs;
}

export async function fetchFreshFromAdapters(
  adapters,
  {
    maxAgeMs = DEFAULT_MAX_AGE_MS,
    maxFutureSkewMs = DEFAULT_MAX_FUTURE_SKEW_MS,
    now = Date.now,
    warn = console.warn,
  } = {},
) {
  if (!Array.isArray(adapters) || adapters.length === 0) {
    throw new TypeError("At least one oracle adapter is required");
  }
  if (!Number.isFinite(maxAgeMs) || maxAgeMs <= 0) {
    throw new RangeError("maxAgeMs must be a positive finite number");
  }
  if (!Number.isFinite(maxFutureSkewMs) || maxFutureSkewMs < 0) {
    throw new RangeError("maxFutureSkewMs must be a non-negative finite number");
  }
  if (typeof now !== "function") {
    throw new TypeError("now must be a function");
  }

  const failures = [];

  for (const adapter of adapters) {
    if (!adapter || typeof adapter.fetch !== "function") {
      throw new TypeError("Each oracle adapter must provide a fetch function");
    }

    try {
      const response = await adapter.fetch();
      const onFuture = (skewMs) =>
        warn?.(
          `Oracle adapter "${adapter.name ?? "unnamed"}" returned a timestamp ${skewMs}ms ahead of the local clock; check host NTP drift`,
        );
      if (isFresh(response, now(), maxAgeMs, maxFutureSkewMs, onFuture)) {
        return response;
      }

      adapterMetrics.record(adapter.name ?? "unnamed", "stale", undefined, ERROR_CLASS.STALE_DATA);
      failures.push(
        new Error(`Oracle adapter "${adapter.name ?? "unnamed"}" returned stale or invalid data`),
      );
    } catch (error) {
      failures.push(
        new Error(`Oracle adapter "${adapter.name ?? "unnamed"}" failed`, { cause: error }),
      );
    }
  }

  throw new AggregateError(failures, "No oracle adapter returned fresh data");
}
