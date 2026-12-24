'use strict';

// Simple in-process counters for cache hit/miss metrics.
// Exposed at GET /metrics as Prometheus text format.

const counters = {};

export function incrementCounter(name, labels = {}) {
  const key = JSON.stringify({ name, labels });
  counters[key] = (counters[key] || 0) + 1;
}

export function getCounters() {
  return { ...counters };
}

export function resetCounters() {
  for (const k of Object.keys(counters)) delete counters[k];
}

export function formatPrometheus() {
  const lines = [];
  for (const [key, val] of Object.entries(counters)) {
    const { name, labels } = JSON.parse(key);
    const labelStr = Object.entries(labels).map(([k, v]) => `${k}="${v}"`).join(',');
    lines.push(`${name}{${labelStr}} ${val}`);
  }
  return lines.join('\n');
}
