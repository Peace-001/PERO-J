import { useState } from "react";
import type { MarketUpdate } from "../api";
import { BetsProvider, useBets } from "../bets/BetsContext";
import { useMarketLiveUpdates } from "../hooks/useMarketLiveUpdates";
import type { Market } from "../markets/types";
import BetSlip from "./BetSlip";

type Side = "yes" | "no";

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function readSide(source: unknown, side: Side): number | undefined {
  const entry = Object.entries(record(source)).find(([key]) => key.toLowerCase() === side);
  if (!entry || entry[1] === null || entry[1] === "") return undefined;
  const value = Number(entry[1]);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

function readUpdate(update: MarketUpdate | null, side: Side) {
  const data = record(update?.data);
  const nested = record(data.market);
  return {
    pool: readSide(data.outcome_pools ?? data.outcomePools ?? nested.outcome_pools, side),
    odds: readSide(data.odds ?? nested.odds, side),
  };
}

function Panel({ market }: { market: Market }) {
  const { latestUpdate, connected, error } = useMarketLiveUpdates(market.id);
  const { placeBet } = useBets();
  const [side, setSide] = useState<Side>("yes");

  const live = { yes: readUpdate(latestUpdate, "yes"), no: readUpdate(latestUpdate, "no") };
  const pools = {
    yes: live.yes.pool ?? market.yesPoolXlm ?? 0,
    no: live.no.pool ?? market.noPoolXlm ?? 0,
  };
  const total = pools.yes + pools.no;
  const odds = (s: Side) => live[s].odds ?? (pools[s] > 0 ? total / pools[s] : undefined);
  const yesPercent = total > 0 ? (pools.yes / total) * 100 : 50;

  return (
    <>
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h3>Live pools</h3>
        <div
          role="img"
          aria-label={total > 0 ? `Yes ${yesPercent.toFixed(1)}%, No ${(100 - yesPercent).toFixed(1)}%` : "No bets yet"}
          style={{ display: "flex", height: 10, borderRadius: 999, overflow: "hidden", background: "var(--border-color)" }}
        >
          {total > 0 && (
            <>
              <div style={{ width: `${yesPercent}%`, background: "var(--green)" }} />
              <div style={{ flex: 1, background: "var(--red)" }} />
            </>
          )}
        </div>
        <div role="group" aria-label="Outcome" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(["yes", "no"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={side === s} onClick={() => setSide(s)} style={{ opacity: side === s ? 1 : 0.7 }}>
              {s === "yes" ? "Yes" : "No"}: {pools[s].toLocaleString()} XLM · {odds(s)?.toFixed(2) ?? "—"}x
            </button>
          ))}
        </div>
        <p aria-live="polite" style={{ color: "var(--muted)", fontSize: 12 }}>
          {error ?? (connected ? "Live market updates connected" : "Connecting to live market updates…")}
        </p>
      </section>

      <BetSlip
        pool={pools[side]}
        totalPool={total}
        outcome={side === "yes" ? "Yes" : "No"}
        onPlaceBet={(stake) => {
          void placeBet({ market: market.id, selection: side, odds: odds(side) ?? 1, stake: String(stake) });
          // Signing is asynchronous; BetsProvider reports the real result via toasts.
          return false;
        }}
      />
    </>
  );
}

export default function OpenMarketPanel({ market }: { market: Market }) {
  return (
    <BetsProvider>
      <Panel market={market} />
    </BetsProvider>
  );
}
