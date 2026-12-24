/**
 * ABI cache for the indexer.
 *
 * Positive (registered) ABI lookups are cached for the full TTL, while
 * negative (not-registered) lookups use a much shorter TTL so that a
 * contract registered shortly after a failed lookup is re-discovered
 * quickly instead of waiting for the full cache window to expire.
 *
 * The backing store is an LRUCache so that memory is bounded: once
 * MAX_ABI_ENTRIES entries are resident the least-recently-used entry is
 * evicted automatically.
 */

import { LRUCache } from 'lru-cache';
import { incrementCounter } from './metrics.js';

export const ABI_TTL_MS = 60 * 1000;
export const NOT_REGISTERED_TTL_MS = 2000;
export const MAX_ABI_ENTRIES = 2000;

export class AbiCache {
  constructor({
    ttlMs = ABI_TTL_MS,
    notRegisteredTtlMs = NOT_REGISTERED_TTL_MS,
    max = MAX_ABI_ENTRIES,
  } = {}) {
    this.ttlMs = ttlMs;
    this.notRegisteredTtlMs = notRegisteredTtlMs;
    // LRUCache requires `max` when TTL-based disposal is not the primary
    // eviction mechanism.  We manage our own expiresAt so that positive and
    // negative entries have different TTLs; lru-cache provides the size cap.
    this.cache = new LRUCache({ max });
  }

  get(key) {
    const entry = this.cache.get(key);
    if (!entry) {
      incrementCounter('cache_misses_total', { cache: 'abi' });
      return undefined;
    }

    if (Date.now() >= entry.expiresAt) {
      this.cache.delete(key);
      incrementCounter('cache_misses_total', { cache: 'abi' });
      return undefined;
    }

    incrementCounter('cache_hits_total', { cache: 'abi' });
    return entry.value;
  }

  set(key, value) {
    const ttl = value == null ? this.notRegisteredTtlMs : this.ttlMs;
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttl,
    });
  }

  delete(key) {
    this.cache.delete(key);
  }

  clear() {
    this.cache.clear();
  }
}
