/** Deterministic classes for adapter failures, used in audit logs and metrics. */
export const ERROR_CLASS = Object.freeze({
  /** Transient: timeout, network failure, HTTP 5xx. Safe to retry. */
  RETRYABLE_HTTP: "RETRYABLE_HTTP",
  /** The provider throttled us (HTTP 429). */
  RATE_LIMITED: "RATE_LIMITED",
  /** The response was not the JSON shape we need, or was too large. Not retried. */
  SCHEMA_MISMATCH: "SCHEMA_MISMATCH",
  /** The provider answered, but the data is older than the allowed age. */
  STALE_DATA: "STALE_DATA",
  /** Other client-side HTTP errors (4xx except 429). Not retried. */
  NON_RETRYABLE_HTTP: "NON_RETRYABLE_HTTP",
});

/** Request latency histogram upper bounds, in seconds. */
export const LATENCY_BUCKETS_SECONDS = Object.freeze([0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]);

/** Class for an adapter error, or undefined when it is not one of ours. */
export function classifyAdapterError(error) {
  if (error?.errorClass) {
    return error.errorClass;
  }
  if (error?.status === 429) {
    return ERROR_CLASS.RATE_LIMITED;
  }
  if (error?.retryable) {
    return ERROR_CLASS.RETRYABLE_HTTP;
  }
  return undefined;
}

function label(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
}

/**
 * In-memory Prometheus metrics for adapter requests:
 *
 * - `oracle_adapter_requests_total{adapter,status}` with status
 *   `success`, `failure` or `stale`
 * - `oracle_adapter_errors_total{adapter,class}`
 * - `oracle_adapter_request_duration_seconds` (histogram, per adapter)
 */
export class AdapterMetrics {
  #requests = new Map();
  #errors = new Map();
  #latency = new Map();

  /**
   * @param {string} adapter adapter name
   * @param {"success"|"failure"|"stale"} status outcome of the request
   * @param {number} [durationMs] request duration; omitted when not measured
   * @param {string} [errorClass] one of {@link ERROR_CLASS}
   */
  record(adapter, status, durationMs, errorClass) {
    const requestKey = `${adapter}\u0000${status}`;
    this.#requests.set(requestKey, (this.#requests.get(requestKey) ?? 0) + 1);

    if (errorClass) {
      const errorKey = `${adapter}\u0000${errorClass}`;
      this.#errors.set(errorKey, (this.#errors.get(errorKey) ?? 0) + 1);
    }

    if (Number.isFinite(durationMs)) {
      let histogram = this.#latency.get(adapter);
      if (!histogram) {
        histogram = { buckets: LATENCY_BUCKETS_SECONDS.map(() => 0), sum: 0, count: 0 };
        this.#latency.set(adapter, histogram);
      }
      const seconds = durationMs / 1000;
      LATENCY_BUCKETS_SECONDS.forEach((bound, i) => {
        if (seconds <= bound) {
          histogram.buckets[i] += 1;
        }
      });
      histogram.sum += seconds;
      histogram.count += 1;
    }
  }

  /** Current counters in the Prometheus text exposition format. */
  render() {
    const lines = [
      "# HELP oracle_adapter_requests_total Adapter requests by outcome.",
      "# TYPE oracle_adapter_requests_total counter",
    ];
    for (const [key, count] of this.#requests) {
      const [adapter, status] = key.split("\u0000");
      lines.push(`oracle_adapter_requests_total{adapter="${label(adapter)}",status="${label(status)}"} ${count}`);
    }

    lines.push(
      "# HELP oracle_adapter_errors_total Adapter failures by error class.",
      "# TYPE oracle_adapter_errors_total counter",
    );
    for (const [key, count] of this.#errors) {
      const [adapter, errorClass] = key.split("\u0000");
      lines.push(`oracle_adapter_errors_total{adapter="${label(adapter)}",class="${label(errorClass)}"} ${count}`);
    }

    lines.push(
      "# HELP oracle_adapter_request_duration_seconds Adapter request latency.",
      "# TYPE oracle_adapter_request_duration_seconds histogram",
    );
    for (const [adapter, histogram] of this.#latency) {
      const name = label(adapter);
      LATENCY_BUCKETS_SECONDS.forEach((bound, i) => {
        lines.push(
          `oracle_adapter_request_duration_seconds_bucket{adapter="${name}",le="${bound}"} ${histogram.buckets[i]}`,
        );
      });
      lines.push(
        `oracle_adapter_request_duration_seconds_bucket{adapter="${name}",le="+Inf"} ${histogram.count}`,
        `oracle_adapter_request_duration_seconds_sum{adapter="${name}"} ${histogram.sum}`,
        `oracle_adapter_request_duration_seconds_count{adapter="${name}"} ${histogram.count}`,
      );
    }
    return `${lines.join("\n")}\n`;
  }

  reset() {
    this.#requests.clear();
    this.#errors.clear();
    this.#latency.clear();
  }
}

/** Process-wide registry shared by every adapter and exposed at `/metrics`. */
export const adapterMetrics = new AdapterMetrics();
