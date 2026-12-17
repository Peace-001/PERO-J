# Oracle Adapter Authoring Guide

This guide walks through adding a new data source adapter to the oracle service. Adapters translate external price feeds (HTTP APIs, WebSocket streams, on-chain reads) into the normalized `PriceQuote` shape consumed by the oracle workers.

The worked example throughout this guide is a fictional `CoinGeckoAdapter`, modeled closely on the existing `oracle/src/adapters/binance.js`.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Prerequisites](#prerequisites)
3. [Step 1 — Extend `BaseAdapter`](#step-1--extend-baseadapter)
4. [Step 2 — Implement `resolve()` with HTTP helpers](#step-2--implement-resolve-with-http-helpers)
5. [Step 3 — Register the adapter](#step-3--register-the-adapter)
6. [Step 4 — Configure freshness checks](#step-4--configure-freshness-checks)
7. [Step 5 — Write deterministic fixture tests](#step-5--write-deterministic-fixture-tests)
8. [Step 6 — Wire up configuration and docs](#step-6--wire-up-configuration-and-docs)
9. [Checklist](#checklist)

---

## Architecture Overview

The adapter layer lives in `oracle/src/adapters/`:

| File | Responsibility |
| --- | --- |
| `base.js` | `BaseAdapter` abstract class — lifecycle, retries, normalization contract |
| `http.js` | Shared HTTP helpers (`fetchJson`, timeout/retry wrappers, response validation) |
| `registry.js` | `AdapterRegistry` — maps source names to adapter classes |
| `factory.js` | `createAdapter()` — instantiates adapters from config |
| `index.js` | Barrel export for the adapter package |
| `freshness.js` | Freshness policy evaluation (`isFresh`, `maxAgeMs`, staleness reasons) |
| `binance.js` | Reference implementation (REST + WebSocket) |

Data flow:

```
config ──▶ factory.createAdapter() ──▶ AdapterRegistry lookup
                                            │
                                            ▼
                                    YourAdapter.resolve()
                                            │
                                            ▼
                                    PriceQuote { source, symbol, price, timestamp, ... }
                                            │
                                            ▼
                                    freshness.js ──▶ workers publish on-chain
```

---

## Prerequisites

- Node.js 20+ and the repo dependencies installed (`npm ci` in `oracle/`).
- Familiarity with `oracle/src/adapters/binance.js` and `oracle/src/adapters/base.js`.
- A stable, documented upstream API (or on-chain contract) with a public price endpoint.
- Read `SECURITY.md` before handling any API keys or credentials.

---

## Step 1 — Extend `BaseAdapter`

Every adapter extends `BaseAdapter` from `oracle/src/adapters/base.js`. The base class provides:

- `constructor(config)` — stores `config` and validates required fields via `this.requiredConfig`.
- `resolve(symbol)` — **abstract**; you must implement this.
- `normalize(raw, symbol)` — optional hook to map upstream payloads into `PriceQuote`.
- `healthCheck()` — optional; defaults to a lightweight `resolve()` probe.
- Retry/backoff and timeout handling around `resolve()`.

Create `oracle/src/adapters/coingecko.js`:

```js
// oracle/src/adapters/coingecko.js
import { BaseAdapter } from './base.js';
import { fetchJson, HttpError } from './http.js';

const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';

/**
 * CoinGeckoAdapter — resolves spot prices from the CoinGecko simple/price API.
 *
 * Config:
 *   - apiKey?: string        Optional demo/pro API key (sent as x-cg-demo-api-key)
 *   - baseUrl?: string       Override for tests / self-hosted proxies
 *   - timeoutMs?: number     Per-request timeout (default 5000)
 *   - symbolMap?: Record<string, string>  Override symbol -> CoinGecko id mapping
 */
export class CoinGeckoAdapter extends BaseAdapter {
  static source = 'coingecko';

  static requiredConfig = [];

  // Default mapping from oracle symbols to CoinGecko coin ids.
  // Extend via config.symbolMap when adding new assets.
  static defaultSymbolMap = {
    'BTC/USD': 'bitcoin',
    'ETH/USD': 'ethereum',
    'SOL/USD': 'solana',
  };

  constructor(config = {}) {
    super(config);
    this.baseUrl = config.baseUrl ?? COINGECKO_BASE_URL;
    this.apiKey = config.apiKey;
    this.timeoutMs = config.timeoutMs ?? 5000;
    this.symbolMap = { ...CoinGeckoAdapter.defaultSymbolMap, ...(config.symbolMap ?? {}) };
  }

  /**
   * Resolve a single symbol to a normalized PriceQuote.
   * Throws on unknown symbols or malformed upstream responses.
   */
  async resolve(symbol) {
    const coinId = this.symbolMap[symbol];
    if (!coinId) {
      throw new Error(`CoinGeckoAdapter: unsupported symbol "${symbol}"`);
    }

    const url = `${this.baseUrl}/simple/price?ids=${encodeURIComponent(coinId)}&vs_currencies=usd&include_last_updated_at=true`;

    const headers = { accept: 'application/json' };
    if (this.apiKey) {
      headers['x-cg-demo-api-key'] = this.apiKey;
    }

    const payload = await fetchJson(url, {
      headers,
      timeoutMs: this.timeoutMs,
    });

    const entry = payload?.[coinId];
    if (!entry || typeof entry.usd !== 'number') {
      throw new HttpError(
        `CoinGeckoAdapter: malformed response for ${symbol}`,
        502,
        payload,
      );
    }

    return this.normalize(entry, symbol);
  }

  /**
   * Map the CoinGecko entry into the canonical PriceQuote shape.
   * `timestamp` is seconds in the upstream API; normalize to milliseconds.
   */
  normalize(entry, symbol) {
    return {
      source: CoinGeckoAdapter.source,
      symbol,
      price: entry.usd,
      timestamp: (entry.last_updated_at ?? Math.floor(Date.now() / 1000)) * 1000,
      confidence: 1,
      raw: entry,
    };
  }
}

export default CoinGeckoAdapter;
```

> **Note:** `BaseAdapter` already wraps `resolve()` with retry/backoff. Do **not** add your own retry loop unless the upstream requires special handling (e.g. rate-limit headers). If you do, document why in a comment.

---

## Step 2 — Implement `resolve()` with HTTP helpers

Use the helpers in `oracle/src/adapters/http.js` instead of raw `fetch`:

| Helper | Purpose |
| --- | --- |
| `fetchJson(url, opts)` | GET + JSON parse with timeout and non-2xx → `HttpError` |
| `fetchWithRetry(url, opts)` | Adds exponential backoff on 429/5xx |
| `HttpError` | Carries `status` and `body` for diagnostics |

Rules of thumb:

- **Always** pass `timeoutMs` — the worker's deadline depends on it.
- **Never** log API keys; pass them via `headers`, not query strings.
- Treat any missing/non-numeric price field as a `502` (`HttpError`), not a silent `0`.
- Normalize timestamps to **milliseconds** (CoinGecko returns seconds — see `normalize()` above).
- Keep `resolve()` pure with respect to `this` state; it must be safe to call concurrently.

---

## Step 3 — Register the adapter

### 3.1 `oracle/src/adapters/registry.js`

Add the adapter to the `AdapterRegistry` map so it can be looked up by source name:

```js
// oracle/src/adapters/registry.js (excerpt)
import { BinanceAdapter } from './binance.js';
import { CoinGeckoAdapter } from './coingecko.js'; // <-- add

export const AdapterRegistry = new Map([
  [BinanceAdapter.source, BinanceAdapter],
  [CoinGeckoAdapter.source, CoinGeckoAdapter], // <-- add
]);

export function getAdapterClass(source) {
  const Adapter = AdapterRegistry.get(source);
  if (!Adapter) {
    throw new Error(`Unknown oracle adapter source: "${source}"`);
  }
  return Adapter;
}
```

### 3.2 `oracle/src/adapters/factory.js`

`createAdapter()` reads the source from config and instantiates the class. If the factory has an explicit switch (rather than a registry lookup), add a case:

```js
// oracle/src/adapters/factory.js (excerpt)
import { getAdapterClass } from './registry.js';

export function createAdapter(config) {
  const Adapter = getAdapterClass(config.source);
  return new Adapter(config);
}
```

If your factory validates per-source config keys, add `coingecko` to that allowlist.

### 3.3 `oracle/src/adapters/index.js`

Export the new adapter from the barrel file so workers and tests can import it:

```js
// oracle/src/adapters/index.js (excerpt)
export { BinanceAdapter } from './binance.js';
export { CoinGeckoAdapter } from './coingecko.js'; // <-- add
export { AdapterRegistry, getAdapterClass } from './registry.js';
export { createAdapter } from './factory.js';
export * from './freshness.js';
```

---

## Step 4 — Configure freshness checks

`oracle/src/adapters/freshness.js` decides whether a `PriceQuote` is recent enough to publish. Each adapter declares a freshness policy:

```js
// oracle/src/adapters/freshness.js (excerpt)
export const FRESHNESS_POLICIES = {
  binance: { maxAgeMs: 5_000, minConfidence: 0.9 },
  coingecko: { maxAgeMs: 60_000, minConfidence: 0.8 }, // <-- add
};

export function isFresh(quote, policy = FRESHNESS_POLICIES[quote.source]) {
  if (!policy) return false;
  const age = Date.now() - quote.timestamp;
  return age >= 0 && age <= policy.maxAgeMs && quote.confidence >= policy.minConfidence;
}
```

Guidance:

- Set `maxAgeMs` to roughly **2× the upstream update cadence**. CoinGecko refreshes ~every 30–60s, so `60_000` is safe; Binance streams ticks, so `5_000` suffices.
- `minConfidence` reflects trust in the source. Aggregators (CoinGecko) get `0.8`; direct exchange feeds get `0.9+`.
- If the upstream returns a `last_updated_at` older than `maxAgeMs`, the worker will reject the quote — this is intended. Do **not** substitute `Date.now()` when the upstream timestamp is present (see `normalize()` above, which only falls back when the field is absent).
- Add a unit test in `oracle/test/freshness.test.ts` asserting a stale quote is rejected.

---

## Step 5 — Write deterministic fixture tests

Tests live under `oracle/test/` and follow the structure of `oracle/test/adapters.test.ts`. Fixtures live in `oracle/test/fixtures/`.

### 5.1 Add a fixture

Create `oracle/test/fixtures/coingecko.simple-price.json`:

```json
{
  "bitcoin": {
    "usd": 61234.56,
    "last_updated_at": 1710000000
  },
  "ethereum": {
    "usd": 3456.78,
    "last_updated_at": 1710000000
  }
}
```

### 5.2 Add the test

Create `oracle/test/coingecko.adapter.test.ts`:

```ts
// oracle/test/coingecko.adapter.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CoinGeckoAdapter } from '../src/adapters/coingecko.js';
import { createAdapter } from '../src/adapters/factory.js';
import { isFresh } from '../src/adapters/freshness.js';

const fixture = JSON.parse(
  readFileSync(join(__dirname, 'fixtures/coingecko.simple-price.json'), 'utf8'),
);

describe('CoinGeckoAdapter', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves BTC/USD from a fixture', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => fixture,
      }),
    );

    const adapter = new CoinGeckoAdapter();
    const quote = await adapter.resolve('BTC/USD');

    expect(quote).toMatchObject({
      source: 'coingecko',
      symbol: 'BTC/USD',
      price: 61234.56,
      timestamp: 1710000000 * 1000,
    });
  });

  it('throws on unsupported symbols', async () => {
    const adapter = new CoinGeckoAdapter();
    await expect(adapter.resolve('DOGE/USD')).rejects.toThrow(/unsupported symbol/);
  });

  it('is constructible via the factory', () => {
    const adapter = createAdapter({ source: 'coingecko' });
    expect(adapter).toBeInstanceOf(CoinGeckoAdapter);
  });

  it('produces quotes that pass the freshness policy', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(1710000000 * 1000 + 10_000));

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => fixture,
      }),
    );

    const adapter = new CoinGeckoAdapter();
    const quote = await adapter.resolve('BTC/USD');

    expect(isFresh(quote)).toBe(true);
    vi.useRealTimers();
  });
});
```

Testing rules:

- **Never** hit the real network in tests. Stub `fetch` (or inject a mock `fetchJson`).
- **Freeze time** with `vi.useFakeTimers()` whenever asserting on `timestamp` or freshness.
- Store raw upstream payloads in `oracle/test/fixtures/` — one file per endpoint.
- Assert on the **normalized** `PriceQuote`, not the raw payload.
- Cover at minimum: happy path, unknown symbol, malformed response, factory construction, freshness.

Run the suite:

```bash
cd oracle
npm test -- coingecko
```

---

## Step 6 — Wire up configuration and docs

1. **Config schema** — if `oracle/src/config.js` (or equivalent) validates adapter configs, add a `coingecko` entry with `apiKey` (optional, secret), `baseUrl`, `timeoutMs`, and `symbolMap`.
2. **Environment variables** — document `COINGECKO_API_KEY` in `.env.example` and the deployment manifests under `k8s/`. Never commit real keys.
3. **Workers** — if a worker enumerates sources, add `coingecko` to its source list (see `oracle/src/workers/`).
4. **Docs** — add the source to `oracle/README.md` and any supported-sources table.
5. **CODEOWNERS** — `oracle/` is already covered by `.github/CODEOWNERS`; no change needed unless you add a new top-level directory.

---

## Checklist

Before opening a PR:

- [ ] `oracle/src/adapters/<name>.js` extends `BaseAdapter` and implements `resolve()`.
- [ ] HTTP calls go through `oracle/src/adapters/http.js` with an explicit `timeoutMs`.
- [ ] Timestamps are normalized to milliseconds; missing prices throw `HttpError`.
- [ ] Adapter is registered in `registry.js`, exported from `index.js`, and constructible via `factory.js`.
- [ ] Freshness policy added to `FRESHNESS_POLICIES` in `freshness.js` with a matching test.
- [ ] Fixture added under `oracle/test/fixtures/` and tests added under `oracle/test/`.
- [ ] `npm test` passes with no network access.
- [ ] Secrets documented in `.env.example`; no keys committed.
- [ ] `oracle/README.md` updated with the new source.

---

## Reference

- `oracle/src/adapters/base.js` — `BaseAdapter` contract
- `oracle/src/adapters/http.js` — HTTP helpers
- `oracle/src/adapters/binance.js` — reference adapter (REST + WebSocket)
- `oracle/src/adapters/registry.js` — `AdapterRegistry`
- `oracle/src/adapters/factory.js` — `createAdapter()`
- `oracle/src/adapters/freshness.js` — freshness policies
- `oracle/test/adapters.test.ts` — test patterns
- `SECURITY.md` — vulnerability disclosure