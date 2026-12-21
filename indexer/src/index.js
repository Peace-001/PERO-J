import dotenv from "dotenv";
import { SorobanRpc, StrKey } from "@stellar/stellar-sdk";
import { startApi } from "./api.js";
import { db } from "./db.js";
import { registerFixtures } from "./registerFixtures.js";
import { reloadSacMap } from "./sac.js";
import { validateNetwork } from "./validateNetwork.js";
import { resolvePollMs } from "./resolvePollMs.js";
import { handleOracleSubmission } from "./handlers/oracle_submission.js";
import { handleOracleDispute } from "./handlers/oracle_dispute.js";
import { handleOracleFinalized } from "./handlers/oracle_finalized.js";
import { decode, evictContractMeta } from "./decoder.js";
import { dispatchContractEvent, isExplorerUpdateEvent, updateEventContractId } from "./router/registry.js";
import { validateRawEvent } from "./eventSchema.js";
import { publish } from "./redis.js";
import { incCounter } from "./metrics.js";
import { startDlqRetryWorker } from "./dlq-worker.js";
import { startDriftDetector } from "./drift-detector.js";
import { detectReorg, fetchLedgerHashes, REORG_WINDOW } from "./reorg.js";
import { oracleDisputes } from "./oracleDisputes.js";
import { getCouncilInactivityConfig, startCouncilInactivityMonitor } from "./monitors/councilInactivity.js";

dotenv.config();

/** @typedef {import('./types.js').HealthState} HealthState */

const RPC_URL = process.env.SOROBAN_RPC_URL || "https://soroban-testnet.stellar.org";
const START_LEDGER = Number(process.env.START_LEDGER || 0);
const POLL_MS = resolvePollMs();
const LEADERBOARD_REFRESH_MS = 60_000;
const RPC_ERROR_THRESHOLD = 3;

/** Env-configured explorer contract ID used to detect ABI-update events. */
const EXPLORER_CONTRACT_ID = process.env.SOROBAN_EXPLORER_CONTRACT_ID ?? null;

/**
 * Advisory lock id for the single active writer. Only the instance holding
 * it polls the RPC and writes; others stand by and take over on release.
 */
const INDEXER_LOCK_ID = 837;
const WRITER_STANDBY_POLL_MS = 5000;
const WRITER_HEARTBEAT_MS = 5000;

let rpc = new SorobanRpc.Server(RPC_URL, { allowHttp: true });

/**
 * Shared health state exposed to the REST API via api.js.
 * Updated each time a ledger is successfully indexed.
 *
 * @type {HealthState}
 */
export const health = {
  /** Timestamp (ms) of the last successfully processed ledger, or null if none yet. */
  lastIndexedAt: null,
  /** Most-recently processed ledger sequence number. */
  lastLedger: null,
  /** Process start time for uptime calculation. */
  startedAt: Date.now(),
};

/**
 * Recursively walk decoded topic/data values and collect every Stellar
 * public key (strkey `G…`, 56 chars) found in the structure.
 *
 * Handles nested arrays and plain objects so addresses embedded in
 * structs, vectors, and maps are all discovered.
 *
 * @param {*} values - Decoded value(s) to scan.
 * @param {Set<string>} [found] - Accumulator for deduplication.
 * @returns {string[]} Deduplicated list of Stellar public keys.
 */
export function extractAddresses(values, found = new Set()) {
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

/**
 * Index all contract events for a single ledger sequence number.
 *
 * Fetches paginated events from the RPC, validates each one, decodes it,
 * evicts stale ABI cache entries for explorer-contract update events, persists
 * the whole batch atomically in a single DB transaction, and publishes
 * post-commit notifications to Redis (fire-and-forget).
 *
 * @param {number} ledger                   - Ledger sequence number to index.
 * @param {object} [rpcClient=rpc]          - SorobanRpc.Server instance (injectable for tests).
 * @param {object} [options={}]             - Optional behaviour flags.
 * @param {number|null} [options.onlyLedger]     - When set, only events from this ledger are indexed (backfill mode).
 * @param {boolean} [options.submitOnchain]      - When false, skip on-chain submission (backfill mode).
 * @returns {Promise<number>} The latest ledger sequence seen by the RPC.
 */
export async function indexLedger(ledger, rpcClient = rpc, options = {}) {
  const { onlyLedger = null, submitOnchain = true } = options;

  // ── 1. Fetch all paginated events for this ledger ─────────────────────────
  const latestLedgerInfo = await rpcClient.getLatestLedger();
  const latestLedger = latestLedgerInfo.sequence;

  const rawEvents = [];
  let paginationCursor;

  while (true) {
    const res = await rpcClient.getEvents({
      startLedger: ledger,
      cursor: paginationCursor,
      filters: [{ type: "contract" }],
      limit: 200,
    });

    // Guard against RPC ledger advancing mid-fetch.
    if (res.latestLedger !== latestLedger) {
      throw new Error(
        `RPC ledger changed during event fetch (${res.latestLedger} -> ${latestLedger}); retrying`
      );
    }

    // In onlyLedger mode (backfill), stop as soon as we pass the target ledger.
    const eventsThisPage = onlyLedger !== null
      ? res.events.filter((ev) => ev.ledger === onlyLedger)
      : res.events;

    rawEvents.push(...eventsThisPage);

    // Pagination is complete when the page is not full or when backfill mode
    // has consumed all matching events on this page.
    const reachedEndLedger =
      onlyLedger !== null && res.events.some((ev) => ev.ledger > onlyLedger);

    if (res.events.length < 200 || reachedEndLedger) {
      break;
    }

    const nextCursor = res.events.at(-1)?.pagingToken;
    if (!nextCursor || nextCursor === paginationCursor) {
      throw new Error("RPC event pagination did not advance; retrying");
    }
    paginationCursor = nextCursor;
  }

  // ── 2. Validate, decode, and route each event ─────────────────────────────
  const batch = [];

  for (const ev of rawEvents) {
    // Validate the raw event shape before attempting to decode.
    const validation = validateRawEvent(ev);
    if (!validation.ok) {
      await sendToDeadLetter(ev, `schema validation failed: ${validation.reason}`);
      continue;
    }

    // On-chain `update` events from the explorer contract invalidate the
    // in-memory ABI cache immediately, so an ABI update is reflected
    // near-instantly rather than waiting for the 60s LRU TTL.
    if (isExplorerUpdateEvent(ev)) {
      const targetContractId = updateEventContractId(ev);
      if (targetContractId) {
        evictContractMeta(targetContractId);
      }
      // Explorer update events are routing/meta events only — not persisted.
      continue;
    }

    let decoded;
    try {
      decoded = await decode(ev);
    } catch (err) {
      await sendToDeadLetter(ev, `decode failed: ${err.message}`);
      continue;
    }

    // Route oracle-specific events to their dedicated handlers.
    if (decoded.function === "oracle_submission") {
      const topics = ev.topic.map((t) => {
        try {
          return typeof t.sym === "function" ? t.sym() : t.value?.()?.sym?.() ?? String(t);
        } catch {
          return String(t);
        }
      });
      await handleOracleSubmission(decoded, topics, ev.value);
    } else if (decoded.function === "oracle_dispute") {
      const topics = ev.topic.map((t) => {
        try {
          return typeof t.sym === "function" ? t.sym() : t.value?.()?.sym?.() ?? String(t);
        } catch {
          return String(t);
        }
      });
      await handleOracleDispute(decoded, topics, ev.value);
    } else if (decoded.function === "oracle_finalized") {
      const topics = ev.topic.map((t) => {
        try {
          return typeof t.sym === "function" ? t.sym() : t.value?.()?.sym?.() ?? String(t);
        } catch {
          return String(t);
        }
      });
      await handleOracleFinalized(decoded, topics, ev.value);
    }

    batch.push(decoded);
  }

  // ── 3. Persist the batch atomically ───────────────────────────────────────
  if (batch.length > 0) {
    await db.persistLedger(batch, { sequence: ledger, hash: null });
  }

  // ── 4. Post-commit: publish to Redis (fire-and-forget) ───────────────────
  for (const decoded of batch) {
    void publish(`stellar:events:${decoded.function}`, {
      type: decoded.function,
      market_id: decoded.contract_id,
      timestamp: new Date().toISOString(),
      state: {
        ledger: decoded.ledger,
        tx_hash: decoded.tx_hash,
        description: decoded.description,
      },
    });
    console.log(`[${decoded.ledger}] ${decoded.function}: ${decoded.description}`);
  }

  // ── 5. Update metrics and health ──────────────────────────────────────────
  if (batch.length > 0) {
    incCounter(
      "indexer_events_processed_total",
      "Total contract events successfully indexed",
      { ledger: String(ledger) }
    );
  }

  health.lastIndexedAt = Date.now();
  health.lastLedger = latestLedger;

  return latestLedger;
}

/**
 * Route an unparseable event to the dead-letter table with the failure reason.
 * Never throws, so a bad event cannot crash the ingestion loop.
 *
 * @param {object} ev - Raw event object
 * @param {string} reason
 */
async function sendToDeadLetter(ev, reason) {
  console.warn(`[dlq] ledger=${ev?.ledger} tx=${ev?.txHash}: ${reason}`);
  try {
    let raw;
    try {
      raw = JSON.stringify(ev, (_, v) => (typeof v === "bigint" ? v.toString() : v));
    } catch {
      raw = String(ev);
    }
    await db.insertDeadLetter({
      contract_id: typeof ev?.contractId === "string" ? ev.contractId : undefined,
      ledger: ev?.ledger,
      tx_hash: typeof ev?.txHash === "string" ? ev.txHash : undefined,
      reason,
      raw_event: raw,
    });
  } catch (err) {
    console.error("[dlq] failed to persist dead-letter event:", err.message);
  }
}

let shuttingDown = false;
let stopCouncilInactivityMonitor;

function gracefulShutdown() {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  stopCouncilInactivityMonitor?.();
  console.log("Shutdown signal received, finishing current iteration…");
}

process.on("SIGTERM", gracefulShutdown);
process.on("SIGINT", gracefulShutdown);
process.on("SIGHUP", () => {
  console.log("SIGHUP received, reloading environment and SAC map...");
  dotenv.config({ override: true });
  reloadSacMap();
});

/**
 * Run migrations before starting the API/poller.
 *
 * `db.init()` acquires its own Postgres advisory lock internally (see db.js),
 * so two indexer instances starting concurrently cannot run migrations at the
 * same time. There is no need for an additional outer lock here.
 */
async function runMigrations() {
  await db.init();
}

async function run() {
  await runMigrations();
  await registerFixtures().catch((err) => {
    console.error("[fixtures] failed to register ABI fixtures:", err.message);
  });

  startApi();

  const stopDlqWorker = startDlqRetryWorker(db, (payload) => db.upsertEvent(payload));
  const stopDriftDetector = startDriftDetector(db);

  await validateNetwork(rpc);

  const councilMonitorConfig = getCouncilInactivityConfig();
  if (councilMonitorConfig) {
    stopCouncilInactivityMonitor = startCouncilInactivityMonitor({
      fetchActive: oracleDisputes.fetchActive,
      config: councilMonitorConfig,
    });
    console.log("[oracle monitor] council inactivity monitoring enabled");
  } else {
    console.warn(
      "[oracle monitor] disabled: configure ORACLE_CONTRACT_ID, PAGERDUTY_ROUTING_KEY, and ORACLE_COUNCIL_ROSTER",
    );
  }

  const persisted = await db.getCursor();
  let cursor = persisted ?? (START_LEDGER || (await rpc.getLatestLedger()).sequence - 100);
  if (persisted !== null) {
    console.log(`Resuming after persisted ledger ${persisted}`);
  }

  let consecutiveErrors = 0;

  while (!shuttingDown) {
    try {
      const forkLedger = await detectReorg((start, limit) =>
        fetchLedgerHashes(RPC_URL, start, limit)
      );
      if (forkLedger !== null) {
        console.warn(`[reorg] ledger hash mismatch at ${forkLedger} — rolling back and re-indexing`);
        await db.rollbackToLedger(forkLedger);
        cursor = forkLedger;
      }

      const latest = await indexLedger(cursor);
      const hashes = await fetchLedgerHashes(RPC_URL, latest, 1);
      if (hashes.has(latest)) {
        await db.recordLedger(latest, hashes.get(latest), REORG_WINDOW);
      }
      cursor = latest + 1;
      consecutiveErrors = 0;
    } catch (err) {
      consecutiveErrors++;
      incCounter("indexer_errors_total", "Total indexer errors");
      console.error("Indexer error:", err.message);
      if (consecutiveErrors >= RPC_ERROR_THRESHOLD) {
        console.warn(`${consecutiveErrors} consecutive RPC errors — recreating RPC client`);
        rpc = new SorobanRpc.Server(RPC_URL, { allowHttp: true });
        consecutiveErrors = 0;
      }
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }

  stopDlqWorker();
  stopDriftDetector();
  await db.close();
  process.exit(0);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run();
}
