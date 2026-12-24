/**
 * Tests for oracle/src/walletMonitor.js
 *
 * All tests are self-contained — no network calls, no external packages.
 *
 * Covers:
 *  - parseStroops: valid inputs, truncation, no-decimal, bad input
 *  - formatXlm: round-trip, zero, negative
 *  - computeMinReserveStroops: base formula, sponsoring/sponsored, edge cases
 *  - findNativeBalance: found, missing, non-array
 *  - checkHotWalletBalance:
 *      • normal account with no liabilities
 *      • high subentry_count (10 subentries → 6 XLM reserve)
 *      • selling_liabilities reduce spendable
 *      • combined: 10 subentries + 20 XLM selling liabilities → isLow: true
 *      • spendable clamped to 0 when total < reserved
 *      • isLow: false when spendable > minFloor
 *      • isLow: true when spendable < minFloor
 *      • isLow: false exactly at minFloor (boundary)
 *      • num_sponsoring / num_sponsored adjustment
 *      • custom baseReserveStroops (private network)
 *      • missing native balance throws
 *      • invalid address throws
 *      • missing fetchAccount throws
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  BASE_RESERVE_STROOPS,
  STROOPS_PER_XLM,
  parseStroops,
  formatXlm,
  computeMinReserveStroops,
  findNativeBalance,
  checkHotWalletBalance,
} from "../src/walletMonitor.js";

// ── helpers ───────────────────────────────────────────────────────────────────

/** Build a minimal Horizon account stub. */
function makeAccount({
  balance = "100.0000000",
  selling_liabilities = "0.0000000",
  subentry_count = 0,
  num_sponsoring = 0,
  num_sponsored = 0,
} = {}) {
  return {
    subentry_count,
    num_sponsoring,
    num_sponsored,
    balances: [
      {
        asset_type: "native",
        balance,
        selling_liabilities,
      },
    ],
  };
}

/** fetchAccount stub that always returns `account`. */
const stubFetch = (account) => async (_address) => account;

// ── parseStroops ──────────────────────────────────────────────────────────────

describe("parseStroops()", () => {
  it("parses a standard 7-decimal Horizon string", () => {
    assert.equal(parseStroops("1.0000000"), 10_000_000n);
  });

  it("parses zero", () => {
    assert.equal(parseStroops("0.0000000"), 0n);
  });

  it("parses a large balance", () => {
    assert.equal(parseStroops("55.0000000"), 550_000_000n);
  });

  it("parses a string with no decimal point as whole XLM", () => {
    assert.equal(parseStroops("10"), 100_000_000n);
  });

  it("pads short fractional parts to 7 places", () => {
    // "1.5" → "1.5000000" → 15_000_000 stroops
    assert.equal(parseStroops("1.5"), 15_000_000n);
  });

  it("truncates fractional parts longer than 7 places", () => {
    // "1.00000001" → truncates to "1.0000000"
    assert.equal(parseStroops("1.00000001"), 10_000_000n);
  });

  it("parses fractional-only amounts", () => {
    // "0.0000001" → 1 stroop
    assert.equal(parseStroops("0.0000001"), 1n);
  });

  it("throws TypeError for a non-string", () => {
    assert.throws(() => parseStroops(1.5), TypeError);
  });

  it("throws RangeError for a non-numeric string", () => {
    assert.throws(() => parseStroops("abc"), RangeError);
  });

  it("round-trips with formatXlm", () => {
    const original = "29.0000000";
    assert.equal(formatXlm(parseStroops(original)), original);
  });
});

// ── formatXlm ─────────────────────────────────────────────────────────────────

describe("formatXlm()", () => {
  it("formats 1 XLM correctly", () => {
    assert.equal(formatXlm(STROOPS_PER_XLM), "1.0000000");
  });

  it("formats zero", () => {
    assert.equal(formatXlm(0n), "0.0000000");
  });

  it("formats 1 stroop", () => {
    assert.equal(formatXlm(1n), "0.0000001");
  });

  it("formats a large amount", () => {
    assert.equal(formatXlm(550_000_000n), "55.0000000");
  });

  it("formats a negative amount with a minus sign", () => {
    // Negative values are only produced in edge-case tests; checkHotWalletBalance
    // clamps them to zero before returning.
    assert.equal(formatXlm(-10_000_000n), "-1.0000000");
  });

  it("throws TypeError for non-bigint", () => {
    assert.throws(() => formatXlm(1), TypeError);
  });
});

// ── computeMinReserveStroops ──────────────────────────────────────────────────

describe("computeMinReserveStroops()", () => {
  it("returns 1 XLM base reserve for a bare account (0 subentries)", () => {
    // (2 + 0) × 0.5 XLM = 1 XLM = 10_000_000 stroops
    assert.equal(computeMinReserveStroops({ subentry_count: 0 }), 10_000_000n);
  });

  it("adds 0.5 XLM per subentry", () => {
    // (2 + 10) × 0.5 = 6 XLM = 60_000_000 stroops
    assert.equal(computeMinReserveStroops({ subentry_count: 10 }), 60_000_000n);
  });

  it("adds sponsoring entries to the reserve", () => {
    // (2 + 0 + 3 - 0) × 0.5 = 2.5 XLM = 25_000_000 stroops
    assert.equal(
      computeMinReserveStroops({ subentry_count: 0, num_sponsoring: 3, num_sponsored: 0 }),
      25_000_000n,
    );
  });

  it("subtracts sponsored entries from the reserve", () => {
    // (2 + 4 + 0 - 2) × 0.5 = 2 XLM = 20_000_000 stroops
    assert.equal(
      computeMinReserveStroops({ subentry_count: 4, num_sponsoring: 0, num_sponsored: 2 }),
      20_000_000n,
    );
  });

  it("clamps to 0 when sponsored > 2 + subentries + sponsoring", () => {
    // Pathological: (2 + 0 - 10) = negative → clamped to 0
    assert.equal(
      computeMinReserveStroops({ subentry_count: 0, num_sponsoring: 0, num_sponsored: 10 }),
      0n,
    );
  });

  it("defaults missing fields to 0", () => {
    // {} → subentry_count=0, num_sponsoring=0, num_sponsored=0 → same as bare account
    assert.equal(computeMinReserveStroops({}), 10_000_000n);
  });
});

// ── findNativeBalance ─────────────────────────────────────────────────────────

describe("findNativeBalance()", () => {
  it("returns the native entry when present", () => {
    const native = { asset_type: "native", balance: "10.0000000" };
    const other  = { asset_type: "credit_alphanum4", balance: "5.0000000" };
    assert.deepEqual(findNativeBalance([other, native]), native);
  });

  it("returns null when no native entry exists", () => {
    assert.equal(findNativeBalance([{ asset_type: "credit_alphanum4" }]), null);
  });

  it("returns null for an empty array", () => {
    assert.equal(findNativeBalance([]), null);
  });

  it("returns null for a non-array", () => {
    assert.equal(findNativeBalance(null), null);
    assert.equal(findNativeBalance(undefined), null);
  });
});

// ── checkHotWalletBalance ─────────────────────────────────────────────────────

describe("checkHotWalletBalance()", () => {
  const baseOpts = { address: "GABC", minFloorXlm: 10, fetchAccount: null };

  // Helper: run checkHotWalletBalance against a stub account.
  async function check(accountOverrides, extraOpts = {}) {
    const account = makeAccount(accountOverrides);
    return checkHotWalletBalance({
      ...baseOpts,
      fetchAccount: stubFetch(account),
      ...extraOpts,
    });
  }

  it("returns correct fields for a simple account with no liabilities", async () => {
    // 100 XLM total, 0 subentries → 1 XLM reserved, 99 XLM spendable
    const result = await check({ balance: "100.0000000", subentry_count: 0 });

    assert.equal(result.totalBalance,    "100.0000000");
    assert.equal(result.reservedBalance, "1.0000000");   // (2+0) × 0.5 = 1 XLM
    assert.equal(result.spendableBalance, "99.0000000");
    assert.equal(result.minFloor,        "10.0000000");
    assert.equal(result.isLow,           false);
  });

  it("accounts for high subentry_count (10 subentries → 6 XLM reserved)", async () => {
    // 55 XLM, 10 subentries → (2+10)×0.5 = 6 XLM reserved → 49 XLM spendable
    const result = await check({ balance: "55.0000000", subentry_count: 10 });

    assert.equal(result.reservedBalance, "6.0000000");
    assert.equal(result.spendableBalance, "49.0000000");
    assert.equal(result.isLow, false);
  });

  it("subtracts selling_liabilities from spendable balance", async () => {
    // 55 XLM, 0 subentries, 20 XLM selling liabilities
    // reserved = 1 XLM (reserve) + 20 XLM (liabilities) = 21 XLM
    // spendable = 55 - 21 = 34 XLM
    const result = await check({
      balance: "55.0000000",
      selling_liabilities: "20.0000000",
      subentry_count: 0,
    });

    assert.equal(result.reservedBalance, "21.0000000");
    assert.equal(result.spendableBalance, "34.0000000");
  });

  it("reports isLow: true with 10 subentries AND 20 XLM selling liabilities (the motivating case)", async () => {
    // 55 XLM total
    // reserve  = (2+10)×0.5 = 6 XLM
    // liab     = 20 XLM
    // reserved = 26 XLM
    // spendable = 55 - 26 = 29 XLM
    // minFloor  = 30 XLM  → isLow: true
    const result = await check(
      { balance: "55.0000000", subentry_count: 10, selling_liabilities: "20.0000000" },
      { minFloorXlm: 30 },
    );

    assert.equal(result.totalBalance,    "55.0000000");
    assert.equal(result.reservedBalance, "26.0000000");
    assert.equal(result.spendableBalance, "29.0000000");
    assert.equal(result.minFloor,        "30.0000000");
    assert.equal(result.isLow,           true);
  });

  it("reports isLow: false when the same account has minFloor = 29 XLM (boundary: equal → not low)", async () => {
    const result = await check(
      { balance: "55.0000000", subentry_count: 10, selling_liabilities: "20.0000000" },
      { minFloorXlm: 29 },
    );
    assert.equal(result.isLow, false);
  });

  it("clamps spendable to 0 when total < reserved", async () => {
    // 2 XLM total, 10 subentries → reserved = 6 XLM → would be negative without clamp
    const result = await check({ balance: "2.0000000", subentry_count: 10 });

    assert.equal(result.spendableBalance, "0.0000000");
    assert.equal(result.isLow, true);
  });

  it("reports isLow: false when spendable is comfortably above minFloor", async () => {
    const result = await check({ balance: "1000.0000000" }, { minFloorXlm: 10 });
    assert.equal(result.isLow, false);
  });

  it("adjusts reserve correctly for num_sponsoring and num_sponsored", async () => {
    // (2 + 4 + 2 - 1) × 0.5 = 3.5 XLM = 35_000_000 stroops
    const account = {
      subentry_count: 4,
      num_sponsoring: 2,
      num_sponsored: 1,
      balances: [{ asset_type: "native", balance: "10.0000000", selling_liabilities: "0.0000000" }],
    };
    const result = await checkHotWalletBalance({
      address: "GABC",
      minFloorXlm: 1,
      fetchAccount: async () => account,
    });

    assert.equal(result.reservedBalance, "3.5000000");
    assert.equal(result.spendableBalance, "6.5000000");
  });

  it("supports a custom baseReserveStroops for private networks", async () => {
    // Private network with 1 XLM base reserve per entry.
    // (2 + 0) × 1 XLM = 2 XLM reserved
    const result = await check(
      { balance: "10.0000000", subentry_count: 0 },
      { baseReserveStroops: STROOPS_PER_XLM }, // 1 XLM per entry instead of 0.5
    );

    assert.equal(result.reservedBalance, "2.0000000");
    assert.equal(result.spendableBalance, "8.0000000");
  });

  it("throws when no native balance is found", async () => {
    const account = { subentry_count: 0, balances: [{ asset_type: "credit_alphanum4", balance: "10.0000000" }] };
    await assert.rejects(
      () => checkHotWalletBalance({ address: "GABC", minFloorXlm: 1, fetchAccount: async () => account }),
      /no native/i,
    );
  });

  it("throws TypeError for an empty address", async () => {
    await assert.rejects(
      () => checkHotWalletBalance({ address: "", minFloorXlm: 1, fetchAccount: async () => ({}) }),
      TypeError,
    );
  });

  it("throws TypeError when fetchAccount is not a function", async () => {
    await assert.rejects(
      () => checkHotWalletBalance({ address: "GABC", minFloorXlm: 1, fetchAccount: null }),
      TypeError,
    );
  });

  it("uses stroop-accurate BigInt arithmetic (no floating-point drift)", async () => {
    // 10 subentries + 1 stroop selling liability.
    // If float math were used, adding 0.0000001 to 6.0 would drift.
    const account = {
      subentry_count: 10,
      balances: [{ asset_type: "native", balance: "7.0000001", selling_liabilities: "0.0000001" }],
    };
    const result = await checkHotWalletBalance({
      address: "GABC",
      minFloorXlm: 1,
      fetchAccount: async () => account,
    });

    // reserved = 6 XLM + 0.0000001 = 6.0000001
    // spendable = 7.0000001 - 6.0000001 = 1.0000000
    assert.equal(result.reservedBalance,  "6.0000001");
    assert.equal(result.spendableBalance, "1.0000000");
  });
});
