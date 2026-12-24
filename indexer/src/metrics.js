/** Minimal Prometheus counter registry (text exposition format). */
const counters = new Map();
const METRIC_NAME = /^[a-zA-Z_:][a-zA-Z0-9_:]*$/;
const LABEL_NAME = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

function validateMetricName(name) {
  if (!METRIC_NAME.test(name)) throw new TypeError(`Invalid Prometheus metric name: ${name}`);
}

export function incCounter(name, help, labels = {}) {
  validateMetricName(name);
  const c = counters.get(name) ?? { help, values: new Map() };
  const key = labelKey(labels);
  c.values.set(key, (c.values.get(key) ?? 0) + 1);
  counters.set(name, c);
}

export function renderMetrics() {
  let out = '';
  for (const [name, { help, values }] of counters) {
    out += `# HELP ${name} ${help}\n# TYPE ${name} counter\n`;
    for (const [labels, v] of values)
      out += `${name}${labels ? `{${labels}}` : ''} ${v}\n`;
  }
  out += renderHistogramsAndGauges();
  return out;
}

export function resetMetrics() {
  counters.clear();
  histograms.clear();
  gauges.clear();
  indexerLagLedgers = 0;
  registerIndexerMetrics();
}

// ---- Histograms and gauges (issue #1152) ----
export const DEFAULT_BUCKETS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];
const histograms = new Map();
const gauges = new Map();

const labelKey = (labels) =>
  Object.entries(labels)
    .map(([k, v]) => {
      if (!LABEL_NAME.test(k)) throw new TypeError(`Invalid Prometheus label name: ${k}`);
      return `${k}="${String(v).replace(/(["\\])/g, "\\$1").replace(/\n/g, "\\n")}"`;
    })
    .join(",");

/** Add `n` to a counter (labelled). */
export function addCounter(name, help, labels = {}, n = 1) {
  validateMetricName(name);
  const c = counters.get(name) ?? { help, values: new Map() };
  const key = labelKey(labels);
  c.values.set(key, (c.values.get(key) ?? 0) + n);
  counters.set(name, c);
}

export function recordIndexerLag(lag) {
  if (!Number.isSafeInteger(lag) || lag < 0) {
    throw new RangeError("Indexer ledger lag must be a non-negative safe integer");
  }
  indexerLagLedgers = lag;
}

export function recordProcessedEvents(count = 1) {
  addCounter(
    INDEXER_METRICS.processedEvents.name,
    INDEXER_METRICS.processedEvents.help,
    {},
    count,
  );
}

export function recordIndexerError() {
  addCounter(INDEXER_METRICS.errors.name, INDEXER_METRICS.errors.help);
}

/** Count one outbound RPC call and rethrow failures after recording them. */
export async function trackRpcRequest(request) {
  addCounter(INDEXER_METRICS.rpcRequests.name, INDEXER_METRICS.rpcRequests.help);
  try {
    return await request();
  } catch (error) {
    addCounter(INDEXER_METRICS.rpcErrors.name, INDEXER_METRICS.rpcErrors.help);
    throw error;
  }
}

/** Record `value` (seconds) in a labelled histogram with cumulative buckets. */
export function observeHistogram(name, help, labels, value, buckets = DEFAULT_BUCKETS) {
  validateMetricName(name);
  const h = histograms.get(name) ?? { help, buckets, series: new Map() };
  const key = labelKey(labels);
  let s = h.series.get(key);
  if (!s) {
    s = { counts: new Array(h.buckets.length).fill(0), sum: 0, count: 0 };
    h.series.set(key, s);
  }
  h.buckets.forEach((le, i) => {
    if (value <= le) s.counts[i] += 1;
  });
  s.sum += value;
  s.count += 1;
  histograms.set(name, h);
}

/** Register a scalar or labelled gauge callback, evaluated at scrape time. */
export function registerGauge(name, help, getter, labels = {}) {
  validateMetricName(name);
  const gauge = gauges.get(name) ?? { help, series: new Map(), getters: [] };
  gauge.getters.push({ getter, labels });
  gauges.set(name, gauge);
}

/** Set one labelled gauge series. */
export function setGauge(name, help, labels = {}, value) {
  validateMetricName(name);
  const gauge = gauges.get(name) ?? { help, series: new Map(), getters: [] };
  gauge.help = help;
  gauge.series.set(labelKey(labels), { labels, value });
  gauges.set(name, gauge);
}

export function clearGauge(name) {
  gauges.get(name)?.series.clear();
}

function renderHistogramsAndGauges() {
  let out = "";
  for (const [name, { help, buckets, series }] of histograms) {
    out += `# HELP ${name} ${help}\n# TYPE ${name} histogram\n`;
    for (const [labels, s] of series) {
      const sep = labels ? `${labels},` : "";
      buckets.forEach((le, i) => {
        out += `${name}_bucket{${sep}le="${le}"} ${s.counts[i]}\n`;
      });
      out += `${name}_bucket{${sep}le="+Inf"} ${s.count}\n`;
      out += `${name}_sum${labels ? `{${labels}}` : ""} ${s.sum}\n`;
      out += `${name}_count${labels ? `{${labels}}` : ""} ${s.count}\n`;
    }
  }
  for (const [name, gauge] of gauges) {
    const series = new Map(gauge.series);
    for (const { getter, labels } of gauge.getters) {
      try {
        const result = getter();
        const values = Array.isArray(result) ? result : [{ labels, value: result }];
        for (const item of values) {
          const itemLabels = item?.labels ?? labels;
          const value = Number(item?.value);
          if (Number.isFinite(value)) series.set(labelKey(itemLabels), { labels: itemLabels, value });
        }
      } catch {}
    }
    const values = [...series.values()].filter(({ value }) => Number.isFinite(Number(value)));
    if (!values.length) continue;
    out += `# HELP ${name} ${gauge.help}\n# TYPE ${name} gauge\n`;
    for (const { labels, value } of values) {
      const formatted = labelKey(labels);
      out += `${name}${formatted ? `{${formatted}}` : ""} ${Number(value)}\n`;
    }
  }
  return out;
}

registerIndexerMetrics();
