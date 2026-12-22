import { db } from './db.js';

/** Number of recent ledger hashes retained for continuity checks. */
export const REORG_WINDOW = 32;

/**
 * Fetch canonical ledger hashes from the RPC node via the `getLedgers`
 * JSON-RPC method (not exposed by the SDK version in use).
 *
 * @param {string} rpcUrl
 * @param {number} startLedger
 * @param {number} limit
 * @returns {Promise<Map<number, string>>} sequence -> hash
 */
export async function fetchLedgerHashes(rpcUrl, startLedger, limit) {
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getLedgers',
      params: { startLedger, pagination: { limit } },
    }),
  });
  const body = await res.json();
  if (body.error) {
    throw new Error(`getLedgers failed: ${body.error.message}`);
  }
  return new Map(
    (body.result?.ledgers ?? []).map((l) => [Number(l.sequence), l.hash]),
  );
}

/**
 * Compare the stored sliding window of ledger hashes against the RPC node.
 * Returns the lowest stored ledger whose hash no longer matches (the fork
 * point), or null when the window is consistent. Ledgers the RPC node no
 * longer retains are skipped rather than treated as divergence.
 *
 * @param {(start: number, limit: number) => Promise<Map<number, string>>} getHashes
 * @returns {Promise<number|null>}
 */
export async function detectReorg(getHashes) {
  const stored = await db.getIndexedLedgers(REORG_WINDOW);
  if (!stored.length) {
    return null;
  }
  const first = stored[0].ledger;
  const last = stored[stored.length - 1].ledger;
  const canonical = await getHashes(first, last - first + 1);
  for (const { ledger, hash } of stored) {
    const current = canonical.get(ledger);
    if (current !== undefined && current !== hash) {
      return ledger;
    }
  }
  return null;
}

/**
 * Roll back indexed state from the fork ledger `forkLedger` onward inside a
 * single transaction so the indexer can resume polling from that ledger.
 *
 * @param {number} forkLedger
 * @returns {Promise<void>}
 */
export async function rollbackFromLedger(forkLedger) {
  await db.withTransaction(async (client) => {
    await client.query('DELETE FROM events WHERE ledger >= $1', [forkLedger]);
    await client.query('DELETE FROM bets WHERE ledger >= $1', [forkLedger]);
    await client.query(
      'DELETE FROM checkpoint_state WHERE ledger >= $1',
      [forkLedger],
    );
  });
}

/**
 * Reorg detector class consolidating the former CommonJS `reorgDetector.js`
 * module. Wraps `detectReorg` with a configurable RPC URL and exposes a
 * `check()` method returning the fork ledger (or null).
 */
export class ReorgDetector {
  /**
   * @param {string} rpcUrl
   * @param {number} [window=REORG_WINDOW]
   */
  constructor(rpcUrl, window = REORG_WINDOW) {
    this.rpcUrl = rpcUrl;
    this.window = window;
  }

  /**
   * @returns {Promise<number|null>}
   */
  async check() {
    return detectReorg((start, limit) =>
      fetchLedgerHashes(this.rpcUrl, start, limit),
    );
  }
}

/**
 * Convenience factory mirroring the former CommonJS default export.
 *
 * @param {string} rpcUrl
 * @param {number} [window]
 * @returns {ReorgDetector}
 */
export function createReorgDetector(rpcUrl, window) {
  return new ReorgDetector(rpcUrl, window);
}

export default ReorgDetector;
