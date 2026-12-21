/**
 * backfill.js — historical event ingestion for the Soroban indexer.
 *
 * Fetches past ledger ranges from Soroban RPC in configurable batches and
 * writes decoded events to the database.  Progress is checkpointed after each
 * committed batch so the process can be safely interrupted and resumed.
 *
 * CLI flags (parsed by parseBackfillArgs):
 *   --from-ledger   <n>   First ledger to index (required unless a checkpoint exists)
 *   --to-ledger     <n>   Last ledger to index (optional; defaults to current latest)
 *   --batch-size    <n>   Ledgers per RPC call (default 100)
 *   --rps           <n>   Max RPC calls per second (default 10, 0 = unlimited)
 *   --contract-id   <id>  Optional contract filter — only index events for this contract
 *
 * Acceptance criteria:
 *  - 1,000 ledgers use batched getEvents calls, not 1,000 single-ledger calls.
 *  - SIGTERM/SIGINT saves the last committed ledger via setBackfillCheckpoint and exits 0.
 *  - Re-running --from-ledger resumes from the persisted checkpoint without duplicating rows.
 */

import dotenv from "dotenv";
import { SorobanRpc, StrKey } from "@stellar/stellar-sdk";
import { db } from "./db.js";
import { decode } from "./decoder.js";
import { submitEvent } from "./contract.js";

dotenv.config();

// ─── Address extraction (inlined from index.js to avoid importing api.js) ────

/**
 * Recursively walk decoded topic/data values and collect every Stellar
 * public key (strkey `G…`, 56 chars) found in the structure.
 *
 * @param {*} values - Decoded value(s) to scan.
 * @param {Set<string>} [found] - Accumulator for deduplication.
 * @returns {string[]} Deduplicated list of Stellar public keys.
 */
function extractAddresses(values, found = new Set()) {
  if (values === null || values === undefined) {
    return [...found];
  }

  if (typeof values === "string") {
    if (values.length === 56 && values.startsWith("G")) {
      try {
        if (StrKey.isValidEd25519PublicKey(values)) {
          found.add(values);
        }
      } catch {
        // Not a valid strkey — ignore.
      }
    }
    return [...found];
  }

  if (Array.isArray(values)) {
    for (const item of values) {
      extractAddresses(item, found);
    }
    return [...found];
  }

  if (typeof values === "object") {
    for (const value of Object.values(values)) {
      extractAddresses(value, found);
    }
  }

  return [...found];
}

// ─── Argument parsing ─────────────────────────────────────────────────────────

const DEFAULTS = {
  batchSize: 100,
  rps: 10,
};

/**
 * Parse the backfill CLI arguments.
 *
 * @param {string[]} argv - Process argv slice (everything after `node backfill.js`)
 * @returns {{
 *   fromLedger: number | null,
 *   toLedger:   number | null,
 *   batchSize:  number,
 *   rps:        number,
 *   contractId: string | null,
 * }}
 */
export function parseBackfillArgs(argv = []) {
  let fromLedger = null;
  let toLedger = null;
  let batchSize = DEFAULTS.batchSize;
  let rps = DEFAULTS.rps;
  let contractId = null;

  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const next = argv[i + 1];

    switch (flag) {
      case "--from-ledger":
        fromLedger = parsePositiveInt(next, "--from-ledger");
        i++;
        break;
      case "--to-ledger":
        toLedger = parsePositiveInt(next, "--to-ledger");
        i++;
        break;
      case "--batch-size":
        batchSize = parsePositiveInt(next, "--batch-size");
        i++;
        break;
      case "--rps":
        rps = parseNonNegativeInt(next, "--rps");
        i++;
        break;
      case "--contract-id":
        if (!next || next.startsWith("--")) {
          throw new Error("--contract-id requires a value");
        }
        contractId = next;
        i++;
        break;
      default:
        if (flag.startsWith("--")) {
          throw new Error(`Unknown flag: ${flag}`);
        }
    }
  }

  return { fromLedger, toLedger, batchSize, rps, contractId };
}

function parsePositiveInt(val, flag) {
  const n = Number(val);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`${flag} must be a positive integer, got: ${JSON.stringify(val)}`);
  }
  return n;
}

function parseNonNegativeInt(val, flag) {
  const n = Number(val);
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`${flag} must be a non-negative integer, got: ${JSON.stringify(val)}`);
  }
  return n;
}

// ─── Rate limiter ─────────────────────────────────────────────────────────────

/**
 * Minimal token-bucket rate limiter.
 * Call throttle() before each RPC request; it resolves immediately when the
 * rate is not yet saturated, or after a short wait when it is.
 *
 * @param {number} rps - Max calls per second (0 = unlimited).
 * @returns {{ throttle: () => Promise<void> }}
 */
export function createRateLimiter(rps) {
  if (rps <= 0) {
    return { throttle: () => Promise.resolve() };
  }

  const minIntervalMs = 1000 / rps;
  let lastCallAt = 0;

  return {
    async throttle() {
      const now = Date.now();
      const wait = minIntervalMs - (now - lastCallAt);
      if (wait > 0) {
        await new Promise((r) => setTimeout(r, wait));
      }
      lastCallAt = Date.now();
    },
  };
}

// ─── Core backfill logic ──────────────────────────────────────────────────────

/**
 * Fetch and persist events for a single ledger batch [batchStart, batchEnd].
 *
 * Sends one getEvents RPC call covering the entire range.  The Soroban RPC
 * `getEvents` endpoint accepts a startLedger and returns events up to its
 * internal page limit; we iterate cursors until we have all events in range.
 *
 * @param {object}             opts
 * @param {SorobanRpc.Server}  opts.rpc
 * @param {number}             opts.batchStart
 * @param {number}             opts.batchEnd
 * @param {string|null}        opts.contractId   - Optional contract filter
 * @param {{ throttle: () => Promise<void> }} opts.limiter
 * @param {function}           [opts.upsertEvent] - Override for db.upsertEvent (for tests)
 * @returns {Promise<number>}  Count of events persisted in this batch
 */
export async function fetchAndPersistBatch({ rpc, batchStart, batchEnd, contractId, limiter, upsertEvent }) {
  let cursor = null;
  let eventCount = 0;

  // Resolve the persist function: injected override wins, otherwise use the real db.
  const persist = upsertEvent ?? ((ev) => db.upsertEvent(ev));

  // Build the filter list.  When a contractId is specified we narrow to that
  // contract; otherwise we ingest all contract events in the ledger range.
  const filters = contractId
    ? [{ type: "contract", contractIds: [contractId] }]
    : [{ type: "contract" }];

  do {
    await limiter.throttle();

    const request = {
      startLedger: batchStart,
      filters,
      limit: 200,
    };
    if (cursor) {
      request.cursor = cursor;
      // When paginating with a cursor the startLedger must be omitted so the
      // RPC server continues from exactly where it left off.
      delete request.startLedger;
    }

    const res = await rpc.getEvents(request);
    const events = res.events ?? [];

    for (const ev of events) {
      // Skip events beyond the requested range (the RPC may return a few extra
      // when the range boundary falls mid-ledger).
      if (ev.ledger > batchEnd) {
        cursor = null; // stop pagination — we've passed the range
        break;
      }

      const decoded = await decode(ev);
      decoded.event_addresses = extractAddresses([decoded.topic, decoded.data]);
      const onchain_seq = await submitEvent(decoded);
      if (onchain_seq !== null) {
        decoded.onchain_seq = onchain_seq;
      }
      await persist(decoded);
      eventCount++;
    }

    // The RPC returns a nextCursor when there are more pages; null/undefined
    // means this was the last page.
    cursor = events.length === 200 ? (res.nextCursor ?? null) : null;

    // If the last event in this page was already past batchEnd we can stop.
    if (events.length > 0 && events[events.length - 1].ledger > batchEnd) {
      cursor = null;
    }
  } while (cursor);

  return eventCount;
}

// ─── Main entry point ─────────────────────────────────────────────────────────

/**
 * Run the full backfill.
 *
 * @param {object}            [opts]
 * @param {string[]}          [opts.argv]        - CLI args (defaults to process.argv slice)
 * @param {SorobanRpc.Server} [opts.rpc]         - Injected RPC client (for tests)
 * @param {object}            [opts.dbClient]    - Injected db object (for tests)
 * @returns {Promise<void>}
 */
export async function runBackfill({ argv, rpc: rpcOverride, dbClient: dbOverride } = {}) {
  const args = parseBackfillArgs(argv ?? process.argv.slice(2));
  const rpcUrl = process.env.SOROBAN_RPC_URL || "https://soroban-testnet.stellar.org";
  const rpc = rpcOverride ?? new SorobanRpc.Server(rpcUrl, { allowHttp: true });
  const dbApi = dbOverride ?? db;

  // ── Determine ledger range ─────────────────────────────────────────────────

  // Resume from persisted checkpoint if available.  The checkpoint is the last
  // committed ledger, so we resume from checkpoint + 1.
  const checkpoint = await dbApi.getBackfillCheckpoint();
  const resumeFrom = checkpoint !== null ? checkpoint + 1 : null;

  let firstLedger = resumeFrom ?? args.fromLedger;
  if (firstLedger === null) {
    throw new Error(
      "No --from-ledger provided and no persisted checkpoint found. " +
        "Pass --from-ledger <n> to start a new backfill."
    );
  }

  // If a checkpoint exists and --from-ledger was also specified, honour the
  // checkpoint (it represents committed progress) but log the override so the
  // operator knows what happened.
  if (resumeFrom !== null && args.fromLedger !== null && args.fromLedger !== resumeFrom) {
    console.log(
      `[backfill] Resuming from persisted checkpoint ledger ${checkpoint} ` +
        `(ignoring --from-ledger ${args.fromLedger})`
    );
    firstLedger = resumeFrom;
  }

  let lastLedger = args.toLedger;
  if (lastLedger === null) {
    const latest = await rpc.getLatestLedger();
    lastLedger = latest.sequence;
    console.log(`[backfill] --to-ledger not set; using current latest ledger: ${lastLedger}`);
  }

  if (firstLedger > lastLedger) {
    console.log(
      `[backfill] Nothing to do — start ledger ${firstLedger} is already past end ledger ${lastLedger}.`
    );
    return;
  }

  console.log(
    `[backfill] Starting: ledgers ${firstLedger}–${lastLedger}, ` +
      `batch-size=${args.batchSize}, rps=${args.rps || "unlimited"}` +
      (args.contractId ? `, contract-id=${args.contractId}` : "")
  );

  // ── Signal handling ────────────────────────────────────────────────────────

  let stopping = false;
  let lastCommittedLedger = checkpoint; // may be null on a fresh run

  async function handleSignal(sig) {
    if (stopping) return;
    stopping = true;
    console.log(
      `\n[backfill] ${sig} received — finishing current batch then saving checkpoint…`
    );
    // The main loop checks `stopping` after each batch and breaks cleanly.
    // The checkpoint flush is done there so we always save the state from the
    // last fully committed batch.
  }

  process.on("SIGINT", () => handleSignal("SIGINT"));
  process.on("SIGTERM", () => handleSignal("SIGTERM"));

  // ── Main loop ──────────────────────────────────────────────────────────────

  const limiter = createRateLimiter(args.rps);
  let totalEvents = 0;

  for (let batchStart = firstLedger; batchStart <= lastLedger; batchStart += args.batchSize) {
    if (stopping) break;

    const batchEnd = Math.min(batchStart + args.batchSize - 1, lastLedger);

    try {
      const count = await fetchAndPersistBatch({
        rpc,
        batchStart,
        batchEnd,
        contractId: args.contractId,
        limiter,
        upsertEvent: (ev) => dbApi.upsertEvent(ev),
      });

      lastCommittedLedger = batchEnd;
      await dbApi.setBackfillCheckpoint(lastCommittedLedger);
      totalEvents += count;

      console.log(
        `[backfill] Committed ledgers ${batchStart}–${batchEnd} (${count} events, ` +
          `total so far: ${totalEvents})`
      );
    } catch (err) {
      console.error(
        `[backfill] Error processing ledgers ${batchStart}–${batchEnd}: ${err.message}`
      );
      // Flush the checkpoint for the last successfully committed batch before
      // exiting so a retry starts just past the last good position.
      if (lastCommittedLedger !== null) {
        try {
          await dbApi.setBackfillCheckpoint(lastCommittedLedger);
          console.log(
            `[backfill] Checkpoint saved at ledger ${lastCommittedLedger} before exit.`
          );
        } catch (flushErr) {
          console.error(`[backfill] Failed to save checkpoint: ${flushErr.message}`);
        }
      }
      throw err;
    }
  }

  // ── Final checkpoint flush (covers SIGINT/SIGTERM path) ──────────────────
  // Each batch already called setBackfillCheckpoint immediately after committing
  // its events.  The only remaining work here is the SIGINT/SIGTERM path: if
  // the loop broke before writing any batch (stopping=true from the very first
  // iteration) lastCommittedLedger may still equal the pre-run checkpoint, so
  // we only write if we advanced past it.
  if (stopping && lastCommittedLedger !== checkpoint) {
    await dbApi.setBackfillCheckpoint(lastCommittedLedger);
  }

  if (stopping) {
    console.log(
      `[backfill] Stopped early at ledger ${lastCommittedLedger ?? firstLedger - 1}. ` +
        "Re-run to resume."
    );
    process.exit(0);
  }

  console.log(
    `[backfill] Done. Processed ledgers ${firstLedger}–${lastLedger}, ` +
      `${totalEvents} total events.`
  );
}

// ─── CLI entry ────────────────────────────────────────────────────────────────

if (import.meta.url === `file://${process.argv[1]}`) {
  runBackfill().catch((err) => {
    console.error("[backfill] Fatal error:", err.message);
    process.exit(1);
  });
}
