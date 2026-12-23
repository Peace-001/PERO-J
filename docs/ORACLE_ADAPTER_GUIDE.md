# Adding an Oracle Data Adapter

This guide walks through adding a provider to the oracle service. The examples
follow the existing implementations in `oracle/src/adapters/` and use the
same test conventions as `oracle/test/adapters.test.ts`.

## How adapters are wired

The current adapter flow is:

1. An adapter extends `BaseAdapter` and implements `resolve(params)`.
2. `AdapterRegistry` registers adapter instances and maps market slugs or
   categories to adapter names.
3. `determineOutcome` in `oracle/src/workers/auto-submitter.js` asks the
   registry for the adapters matching a market and resolves their outcomes.
4. Tests stub network requests with `fetchImpl` and load fixed responses from
   `oracle/test/fixtures/`.

For a small provider, use `oracle/src/adapters/binance.js` as the model. It
shows the standard `BaseAdapter`, validation, JSON parsing, and outcome helpers.
Providers with more involved resolution logic are wrapped in
`oracle/src/adapters/factory.js`.

## 1. Implement the adapter

Create `oracle/src/adapters/example-quote.js`:

```js
import { BaseAdapter, parsePrice, priceOutcome } from "./base.js";
import { requireString } from "./http.js";

export class ExampleQuoteAdapter extends BaseAdapter {
  constructor(options = {}) {
    super({
      name: "example-quote",
      rateLimit: { capacity: 5, refillPerSecond: 5 },
      ...options,
    });
  }

  async resolve(params) {
    const symbol = requireString(params?.symbol, "symbol");
    const url = new URL("https://quotes.example.test/v1/price");
    url.searchParams.set("symbol", symbol);
    const data = await this.getJson(url);
    const price = parsePrice(data?.price, this.name);
    return priceOutcome(price, params);
  }
}
```

Replace the example endpoint and response fields with the provider's actual
API. `resolve(params)` must return a boolean (`true` means YES). Reject
untrusted or incomplete provider data with an error; do not turn missing data
into a `false` outcome. Use `getJson()` or `fetch()` so requests receive the
base class's timeout, retry, and rate-limit handling. Set the rate limit to
the provider's documented limit.

If authentication is required, read credentials from configuration or
environment variables as `oracle/src/adapters/coinmarketcap.js` does. Never
put real credentials in source code, fixtures, or logs.

## 2. Validate freshness and data

Do not treat a successful HTTP response as proof that its data is current.
When the provider supplies a timestamp:

- Parse it explicitly and reject missing, invalid, or future timestamps.
- Compare it with the event or market's allowed age before deciding an outcome.
- Reject stale data with an error (for example, `AdapterDataError` from
  `oracle/src/adapters/base.js`) rather than using it as a valid result.
- Test boundary cases such as exactly-at-limit, stale, invalid, and future
  timestamps using a fixed clock.

`oracle/src/adapters/freshness.js` exports `fetchFreshFromAdapters()` for
timestamped sources whose `fetch()` returns `last_updated` or `timestamp`. It
returns the first fresh response and fails if all responses are stale or
invalid. It is a separate helper; the usual `BaseAdapter.resolve()` contract
returns a boolean, so use the helper only when the adapter's source and call
flow match that response shape. For a `resolve()` adapter, validate freshness
as part of resolution.

## 3. Register the adapter and its routes

Import and register the adapter in `oracle/src/adapters/index.js`. Add routes
for every market slug or category it should serve. Routes refer to registered
adapter names, and the registry validates them:

```js
import { ExampleQuoteAdapter } from "./example-quote.js";

// Inside createDefaultRegistry(), before defining routes:
registry
  .register(new ExampleQuoteAdapter(options))
  .routeSlug("example-*", ["example-quote"])
  .routeCategory("example", ["example-quote"]);
```

Keep routes specific enough that unrelated markets cannot reach the adapter.
Slug routes take precedence over category routes. If an adapter requires
optional configuration, follow the conditional registration pattern for
`PoliticsAdapter` in `oracle/src/adapters/index.js`.

## 4. Add deterministic fixture tests

Put a scrubbed provider response in `oracle/test/fixtures/`, for example
`example-quote.json`:

```json
{
  "price": "101.25",
  "last_updated": "2026-01-02T03:04:05.000Z"
}
```

In `oracle/test/adapters.test.ts`, load the fixture and inject a fetch stub:

```ts
import { ExampleQuoteAdapter } from "../src/adapters/example-quote.js";

const fixture = readFileSync(
  new URL("./fixtures/example-quote.json", import.meta.url),
  "utf8",
);
const adapter = new ExampleQuoteAdapter({
  fetchImpl: async (url: string | URL) => {
    assert.equal(new URL(url).host, "quotes.example.test");
    return new Response(fixture, { status: 200 });
  },
});

assert.equal(
  await adapter.resolve({ symbol: "EXAMPLE", threshold: 100 }),
  true,
);
```

This uses the existing `readFileSync(new URL(..., import.meta.url))` fixture
pattern in that test file. Keep fixture data deterministic: no live network
calls, current-time values, API keys, or personal data. Add focused cases for
malformed responses and stale/future timestamps as applicable. If route
registration is part of the change, add a registry test that verifies the
market resolves to the new adapter.

## 5. Run the oracle checks

From the `oracle/` directory, run:

```sh
npm test
npm run typecheck
```

Both should pass before opening a pull request. Include the provider's
documented limits, freshness policy, and any required configuration in the
pull request description.
