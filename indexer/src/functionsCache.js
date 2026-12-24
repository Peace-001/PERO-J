import { getRedisSubscriber, publish } from './redis.js';
import { MemoryBackend, SwrCache } from './swrCache.js';

export const FUNCTIONS_INVALIDATED_CHANNEL =
  'stellar:cache:functions:invalidate';
const CACHE_KEY = 'functions:distinct';
const TTL_MS = 60_000;

/**
 * Per-process cache of distinct function names, bounded by a 60s TTL and
 * invalidated on every API replica through Redis pub/sub.
 */
export class FunctionsCache {
  constructor({ subscriber = getRedisSubscriber(), ttlMs = TTL_MS } = {}) {
    this.subscriber = subscriber;
    this.cache = new SwrCache(new MemoryBackend(), {
      softTtlMs: ttlMs,
      hardTtlMs: ttlMs,
    });
    this.clearLocal = () => this.cache.invalidate(CACHE_KEY);
    this.onMessage = (channel) => {
      if (channel === FUNCTIONS_INVALIDATED_CHANNEL) this.clearLocal();
    };
    // Runs on every (re)connect; messages missed while offline are covered by the clear.
    this.onReady = () => {
      this.clearLocal();
      this.subscriber
        .subscribe(FUNCTIONS_INVALIDATED_CHANNEL)
        .catch((err) =>
          console.warn(`[functions-cache] subscribe failed: ${err.message}`),
        );
    };
  }

  start() {
    // The in-memory stub has no connection status and delivers to the handler directly.
    if (this.subscriber.status === undefined) {
      this.subscriber.subscribe(FUNCTIONS_INVALIDATED_CHANNEL, this.clearLocal);
      return;
    }
    this.subscriber.on('message', this.onMessage);
    this.subscriber.on('ready', this.onReady);
    if (this.subscriber.status === 'ready') this.onReady();
  }

  stop() {
    if (this.subscriber.status === undefined) {
      this.subscriber.unsubscribe(
        FUNCTIONS_INVALIDATED_CHANNEL,
        this.clearLocal,
      );
      return;
    }
    this.subscriber.off('message', this.onMessage);
    this.subscriber.off('ready', this.onReady);
  }

  get(loader) {
    return this.cache.get(CACHE_KEY, loader);
  }

  /** Clear this replica immediately, then notify the others. */
  async invalidate() {
    await this.clearLocal();
    await publish(FUNCTIONS_INVALIDATED_CHANNEL, { invalidatedAt: Date.now() });
  }
}
