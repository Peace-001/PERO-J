/**
 * oracle/src/walletMonitor.js
 *
 * Hot-wallet balance monitor for the oracle process.
 *
 * Problem with the naïve approach
 * ────────────────────────────────
 * Comparing raw `nativeBalance.balance` against a floor XLM threshold misses
 * two Stellar-specific deductions that reduce what can actually be spent:
 *
 *   1. Minimum base reserve  — every account must keep
 *        (2 + subentry_count + num_sponsoring - num_sponsored) × BASE_RESERVE_XLM
 *      locked.  Attempting to spend below this floor produces tx_failed /
 *      op_underfunded.
 *
 *   2. Selling liabilities — XLM already committed to open DEX offers is
 *      unavailable for fee payments.
 *
 * This module uses integer stroop arithmetic (1 XLM = 10 000 000 stroops)
 * via BigInt throughout so floating-point rounding can never produce a wrong
 * result.
 *
 * Returned shape
 * ──────────────
 * checkHotWalletBalance resolves to:
 *   {
 *     totalBalance:    string,   // XLM, 7 d.p.
 *     reservedBalance: string,   // XLM, 7 d.p.  (minReserve + sellingLiabilities)
 *     spendableBalance: string,  // XLM, 7 d.p.  (total - reserved)
 *     minFloor:        string,   // XLM, 7 d.p.  (caller-supplied threshold)
 *     isLow:           boolean,  // spendableBalance < minFloor
 *   }
 */

// ── Constants ─────────────────────────────────────────────────────────────────

/** Stellar base reserve in stroops (0.5 XLM × 10 000 000). */
export const BASE_RESERVE_STROOPS = 5_000_000n;

/** Stroops per XLM. */
export const STROOPS_PER_XLM = 10_000_000n;

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Parse a Horizon decimal string (e.g. "55.0000000") into stroops as BigInt.
 * Horizon always returns 7 decimal places; we strip the dot and parse.
 *
 * @param {string} horizonDecimal
 * @returns {bigint}
 */
export function parseStroops(horizonDecimal) {
  if (typeof horizonDecimal !== "string") {
    throw new TypeError(`parseStroops: expected a string, got ${typeof horizonDecimal}`);
  }

  const trimmed = horizonDecimal.trim();
  const dotIdx = trimmed.indexOf(".");

  let wholePart;
  let fracPart;

  if (dotIdx === -1) {
    // No decimal point — treat as whole XLM.
    wholePart = trimmed;
    fracPart = "0000000";
  } else {
    wholePart = trimmed.slice(0, dotIdx);
    // Pad or truncate to exactly 7 decimal places.
    const rawFrac = trimmed.slice(dotIdx + 1);
    fracPart = rawFrac.padEnd(7, "0").slice(0, 7);
  }

  if (!/^\d+$/.test(wholePart) || !/^\d+$/.test(fracPart)) {
    throw new RangeError(`parseStroops: invalid decimal string "${horizonDecimal}"`);
  }

  return BigInt(wholePart) * STROOPS_PER_XLM + BigInt(fracPart);
}

/**
 * Format a stroop BigInt back to a 7-decimal-place XLM string.
 *
 * @param {bigint} stroops
 * @returns {string}  e.g. "29.0000000"
 */
export function formatXlm(stroops) {
  if (typeof stroops !== "bigint") {
    throw new TypeError(`formatXlm: expected a bigint, got ${typeof stroops}`);
  }
  // Negative spendable balances are clamped to zero in checkHotWalletBalance,
  // but we keep the sign here for transparency in tests.
  const negative = stroops < 0n;
  const abs = negative ? -stroops : stroops;
  const whole = abs / STROOPS_PER_XLM;
  const frac = abs % STROOPS_PER_XLM;
  return `${negative ? "-" : ""}${whole}.${String(frac).padStart(7, "0")}`;
}

/**
 * Compute the minimum reserve in stroops for a Stellar account.
 *
 *   minReserve = (2 + subentry_count + num_sponsoring - num_sponsored)
 *                × BASE_RESERVE_STROOPS
 *
 * `num_sponsoring` and `num_sponsored` default to 0 when absent (Horizon
 * accounts that pre-date protocol 15 sponsorship may omit them).
 *
 * @param {object} account  Horizon account object (or any compatible shape).
 * @param {number|string} account.subentry_count
 * @param {number|string} [account.num_sponsoring=0]
 * @param {number|string} [account.num_sponsored=0]
 * @returns {bigint}
 */
export function computeMinReserveStroops(account) {
  const subentries   = BigInt(account.subentry_count   ?? 0);
  const sponsoring   = BigInt(account.num_sponsoring   ?? 0);
  const sponsored    = BigInt(account.num_sponsored    ?? 0);

  const baseEntries = 2n + subentries + sponsoring - sponsored;
  // Guard against pathological accounts where sponsored > 2 + subentries + sponsoring.
  const effective = baseEntries < 0n ? 0n : baseEntries;

  return effective * BASE_RESERVE_STROOPS;
}

/**
 * Find the native (XLM) balance entry in a Horizon account's balances array.
 *
 * @param {Array<object>} balances  account.balances from Horizon
 * @returns {object|null}  The native balance entry, or null if not present.
 */
export function findNativeBalance(balances) {
  if (!Array.isArray(balances)) return null;
  return balances.find((b) => b.asset_type === "native") ?? null;
}

// ── Core function ─────────────────────────────────────────────────────────────

/**
 * Check the spendable XLM balance of the oracle hot wallet.
 *
 * Uses BigInt stroop arithmetic so floating-point rounding is not a factor.
 * The `account` parameter is the raw Horizon account object (or a compatible
 * stub in tests); `fetchAccount` is the function used to retrieve it so the
 * network call can be replaced in tests without module mocking.
 *
 * @param {object} opts
 * @param {string} opts.address            - Hot-wallet Stellar address.
 * @param {number|string} opts.minFloorXlm - Minimum acceptable spendable balance (XLM).
 * @param {(address: string) => Promise<object>} opts.fetchAccount
 *   - Async function that resolves to a Horizon account object.
 * @param {bigint} [opts.baseReserveStroops=BASE_RESERVE_STROOPS]
 *   - Override base reserve per entry (useful for private networks).
 * @returns {Promise<{
 *   totalBalance:    string,
 *   reservedBalance: string,
 *   spendableBalance: string,
 *   minFloor:        string,
 *   isLow:           boolean,
 * }>}
 */
export async function checkHotWalletBalance({
  address,
  minFloorXlm,
  fetchAccount,
  baseReserveStroops = BASE_RESERVE_STROOPS,
}) {
  if (typeof address !== "string" || address.trim() === "") {
    throw new TypeError("checkHotWalletBalance: address must be a non-empty string");
  }
  if (typeof fetchAccount !== "function") {
    throw new TypeError("checkHotWalletBalance: fetchAccount must be a function");
  }

  const minFloorStroops = parseStroops(String(minFloorXlm));
  const account = await fetchAccount(address);

  const nativeEntry = findNativeBalance(account.balances ?? []);
  if (!nativeEntry) {
    throw new Error(`checkHotWalletBalance: no native (XLM) balance found for ${address}`);
  }

  const totalStroops          = parseStroops(nativeEntry.balance);
  const sellingLiabilities    = parseStroops(nativeEntry.selling_liabilities ?? "0.0000000");

  // Recompute with the caller-supplied baseReserveStroops so private networks
  // (e.g. standalone with 0.5 XLM base reserve) work correctly.
  const subentries  = BigInt(account.subentry_count  ?? 0);
  const sponsoring  = BigInt(account.num_sponsoring  ?? 0);
  const sponsored   = BigInt(account.num_sponsored   ?? 0);
  const baseEntries = 2n + subentries + sponsoring - sponsored;
  const effective   = baseEntries < 0n ? 0n : baseEntries;
  const minReserveStroops = effective * baseReserveStroops;

  const reservedStroops  = minReserveStroops + sellingLiabilities;
  const rawSpendable     = totalStroops - reservedStroops;
  const spendableStroops = rawSpendable < 0n ? 0n : rawSpendable;

  return {
    totalBalance:    formatXlm(totalStroops),
    reservedBalance: formatXlm(reservedStroops),
    spendableBalance: formatXlm(spendableStroops),
    minFloor:        formatXlm(minFloorStroops),
    isLow:           spendableStroops < minFloorStroops,
  };
}
