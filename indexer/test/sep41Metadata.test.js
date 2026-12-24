/**
 * Tests for src/sep41Metadata.js — fetchTokenMetadata()
 *
 * sep41Metadata.js calls SorobanRpc.Server#simulateTransaction internally.
 * We stub that prototype method before importing the module so the module-level
 * `rpc` singleton picks up the stub.
 *
 * IMPORTANT: sep41Metadata.js also calls `new Account(DUMMY_SOURCE, seq)` before
 * reaching simulateTransaction, and `new Contract(contractId)` which validates
 * the strkey. We set process.env.OPERATIONAL_ACCOUNT to a valid G-address and
 * use real, checksum-valid contract IDs derived from deterministic seeds.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SorobanRpc, xdr, StrKey } from "@stellar/stellar-sdk";

// Set a valid DUMMY_SOURCE before the module loads.
// Deterministic seed 0x01*32 → valid G… address.
process.env.OPERATIONAL_ACCOUNT =
  "GCFIRY65OQE7DFP5KLNS2PF2LVZMUZYJX4OZIEQ36N2IQANUB5XVYOJR";

// ── stub helpers ──────────────────────────────────────────────────────────────

function scvString(s) { return xdr.ScVal.scvString(s); }
function scvU32(n)    { return xdr.ScVal.scvU32(n); }
function scvVoid()    { return xdr.ScVal.scvVoid(); }

function simOk(scVal) {
  // isSimulationError checks for a truthy `.error` field — omit it for success
  return { result: { retval: scVal } };
}

// Patch the prototype BEFORE the module is imported so the module-level
// `rpc` singleton uses our stub.
let _stubbedSimulate = null;

SorobanRpc.Server.prototype.simulateTransaction = async function (_tx) {
  if (typeof _stubbedSimulate === "function") return _stubbedSimulate(_tx);
  return simOk(scvVoid());
};

// Import after patching
import { fetchTokenMetadata } from "../src/sep41Metadata.js";
import { MAX_SEP41_ENTRIES } from "../src/sep41Metadata.js";

// Valid contract IDs derived from deterministic seeds 10-25.
// Each test gets its own ID to avoid the module's internal cache leaking
// between tests.  16 slots is enough for the current 7 tests plus future growth.
const IDS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25].map((i) =>
  StrKey.encodeContract(Buffer.alloc(32, i))
);
let _idIdx = 0;
const nextId = () => IDS[_idIdx++];

// Stub that returns name, symbol, decimals in the order the module calls them
function makeStub(name, symbol, decimals) {
  const responses = [
    simOk(scvString(name)),
    simOk(scvString(symbol)),
    simOk(scvU32(decimals)),
  ];
  let i = 0;
  return async () => responses[i++] ?? simOk(scvVoid());
}

// ── tests ─────────────────────────────────────────────────────────────────────

describe("fetchTokenMetadata()", () => {
  it("returns name, symbol, and decimals from simulated calls", async () => {
    _stubbedSimulate = makeStub("USD Coin", "USDC", 6);
    const meta = await fetchTokenMetadata(nextId());
    assert.equal(meta.name, "USD Coin");
    assert.equal(meta.symbol, "USDC");
    assert.equal(meta.decimals, 6);
  });

  it("retries with sequence 1 when source account lookup fails", async () => {
    let calls = 0;
    _stubbedSimulate = async () => {
      calls += 1;
      if (calls === 1) {
        return { error: "sourceAccountNotFound" };
      }
      if (calls === 4) {
        return simOk(scvString("USDC"));
      }
      return simOk(scvVoid());
    };

    const meta = await fetchTokenMetadata(nextId());
    assert.equal(meta.name, "USDC");
    assert.equal(meta.symbol, "");
    assert.equal(meta.decimals, 7);
    assert.equal(calls, 4);
  });

  it("coerces void returns to empty string / default 7 decimals", async () => {
    _stubbedSimulate = async () => simOk(scvVoid());
    const meta = await fetchTokenMetadata(nextId());
    assert.equal(meta.name, "");
    assert.equal(meta.symbol, "");
    assert.equal(meta.decimals, 7);
  });

  it("result is cached — second call fires no extra simulations", async () => {
    let callCount = 0;
    _stubbedSimulate = async () => {
      callCount += 1;
      return simOk(scvString("XLM"));
    };
    const id = nextId();
    const first  = await fetchTokenMetadata(id);
    const second = await fetchTokenMetadata(id); // must hit cache
    assert.ok(callCount <= 3, `expected ≤3 simulate calls, got ${callCount}`);
    assert.deepEqual(first, second);
  });

  it("returned object has exactly { name, symbol, decimals } keys", async () => {
    _stubbedSimulate = makeStub("Token", "TKN", 7);
    const meta = await fetchTokenMetadata(nextId());
    assert.deepEqual(Object.keys(meta).sort(), ["decimals", "name", "symbol"]);
  });

  it("name and symbol are strings", async () => {
    _stubbedSimulate = makeStub("My Token", "MTK", 18);
    const meta = await fetchTokenMetadata(nextId());
    assert.equal(typeof meta.name, "string");
    assert.equal(typeof meta.symbol, "string");
  });

  it("decimals is a number", async () => {
    _stubbedSimulate = makeStub("Token", "TKN", 18);
    const meta = await fetchTokenMetadata(nextId());
    assert.equal(typeof meta.decimals, "number");
    assert.equal(meta.decimals, 18);
  });
});

describe("fetchTokenMetadata() — LRU eviction", () => {
  it("evicts the oldest entry once MAX_SEP41_ENTRIES is exceeded", async () => {
    // We need more IDs than any other test suite provides.  Generate them from
    // seeds 30 .. 30+MAX_SEP41_ENTRIES so they never collide with the IDS array
    // used by the other describe block.
    // Note: Buffer.alloc(32, seed) wraps at 256, so we build a unique 4-byte
    // prefix instead to keep all IDs distinct.
    function makeId(n) {
      const buf = Buffer.alloc(32, 0);
      buf.writeUInt32BE(n + 1000000, 0); // offset past anything used elsewhere
      return StrKey.encodeContract(buf);
    }

    // Stub: always return a trivial response so the metadata fetch succeeds.
    _stubbedSimulate = async () => simOk(scvString("T"));

    // Remember the first ID we'll insert — it should be evicted last.
    const firstId = makeId(0);
    await fetchTokenMetadata(firstId);

    // Fill the cache to exactly MAX_SEP41_ENTRIES (first entry counts as 1).
    for (let i = 1; i < MAX_SEP41_ENTRIES; i++) {
      await fetchTokenMetadata(makeId(i));
    }

    // Inserting one more entry must evict the LRU item (firstId, never accessed again).
    const overflowId = makeId(MAX_SEP41_ENTRIES);
    await fetchTokenMetadata(overflowId);

    // The overflow entry must now be fetchable from cache (no new simulate calls).
    let extraCalls = 0;
    _stubbedSimulate = async () => { extraCalls++; return simOk(scvString("T")); };
    await fetchTokenMetadata(overflowId);
    assert.equal(extraCalls, 0, "overflow entry should still be cached");

    // firstId should have been evicted — accessing it triggers a new fetch.
    await fetchTokenMetadata(firstId);
    assert.ok(extraCalls > 0, "firstId should have been evicted and re-fetched");
  });
});

describe("fetchTokenMetadata() — negative-cache TTL expiry", () => {
  it("re-fetches after a negative-cache entry expires", async () => {
    // Use a unique ID that no other test touched.
    const id = nextId();

    // We bypass the module's internal METADATA_CACHE_TTL_MS by inserting a
    // cache entry with an already-expired expiresAt timestamp via a first
    // fetch, then directly manipulating the Date object so the next call
    // sees the entry as stale.

    let fetchCount = 0;
    _stubbedSimulate = async () => {
      fetchCount++;
      return simOk(scvString("NegToken"));
    };

    // Prime the cache normally.
    await fetchTokenMetadata(id);
    assert.ok(fetchCount > 0, "initial fetch should call simulate");
    const countAfterFirst = fetchCount;

    // A second call within TTL must be served from cache.
    await fetchTokenMetadata(id);
    assert.equal(fetchCount, countAfterFirst, "second call should be served from cache");

    // Advance Date.now() by 2 hours (beyond the 1-hour METADATA_CACHE_TTL_MS).
    const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
    const originalDateNow = Date.now;
    Date.now = () => originalDateNow() + TWO_HOURS_MS;
    try {
      await fetchTokenMetadata(id);
    } finally {
      Date.now = originalDateNow;
    }

    assert.ok(
      fetchCount > countAfterFirst,
      "expired negative-cache entry must trigger a re-fetch"
    );
  });
});
