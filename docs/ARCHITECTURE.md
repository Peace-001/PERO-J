# Architecture Overview

PERO-J is a multi-service prediction-market platform built on Stellar Soroban. This document describes the system components, how data flows end-to-end from on-chain events to the user interface, the canonical port assignments, and the Redis pub/sub channels used for real-time updates.

## System Components

```mermaid
flowchart LR
    subgraph Contracts["Soroban Contracts (Rust)"]
        M["contracts/market"]
        E["contracts/explorer"]
        T["contracts/ipredict-token"]
        R["contracts/referral_registry"]
    end

    RPC["Soroban RPC<br/>(local: :8000)"]

    subgraph Indexer["Indexer / API (Node.js)"]
        IDX["indexer/src/indexer.js<br/>event poller"]
        SRV["indexer/src/server.js<br/>REST + SSE API"]
        RPS["indexer/src/redisPubSub.js"]
        MPS["indexer/src/marketPubSub.js"]
    end

    PG[("PostgreSQL<br/>:5432")]
    RD[("Redis<br/>:6379")]

    subgraph Oracle["Oracle Daemon"]
        DMN["oracle/src/daemon.js"]
        ADP["oracle/src/adapters/*<br/>external data sources"]
        HM["health / metrics<br/>:8081"]
    end

    subgraph Frontend["Frontend"]
        FE["React + Vite<br/>dev :5173 / prod :3000"]
        SP["Status Page<br/>:3005"]
    end

    M --> RPC
    E --> RPC
    T --> RPC
    R --> RPC

    RPC -->|"getEvents / ledger polling"| IDX
    IDX -->|"upsert state"| PG
    IDX -->|"publish events"| RPS
    IDX -->|"publish market updates"| MPS
    RPS --> RD
    MPS --> RD

    RD -->|"subscribe"| SRV
    PG -->|"queries"| SRV
    SRV -->|"REST / SSE"| FE
    SRV -->|"REST"| SP

    ADP -->|"fetch data"| DMN
    DMN -->|"submit_outcome /<br/>finalize_outcome"| RPC
    DMN -->|"health / metrics"| HM
    HM -->|"scrape"| SP
```

### Component responsibilities

| Component | Path | Responsibility |
| --- | --- | --- |
| Market contract | `contracts/market` | Market creation, betting, outcome submission, challenges, council voting, finalization, payouts |
| Explorer contract | `contracts/explorer` | On-chain market/event discovery metadata |
| Token contract | `contracts/ipredict-token` | Platform token used for staking and payouts |
| Referral registry | `contracts/referral_registry` | Referral tracking and rewards |
| Indexer | `indexer/src/indexer.js` | Polls Soroban RPC for contract events and persists derived state |
| API server | `indexer/src/server.js` | Serves REST endpoints and SSE streams to clients |
| Redis pub/sub | `indexer/src/redisPubSub.js`, `indexer/src/marketPubSub.js` | Fan-out of indexed events and market updates to API subscribers |
| Oracle daemon | `oracle/src/daemon.js` | Fetches external data via adapters and submits/finalizes outcomes on-chain |
| Oracle adapters | `oracle/src/adapters/*` | External data source integrations (5+ adapters) |
| Frontend | React + Vite app | User-facing market UI consuming REST + SSE |
| Status page | Public status service | Displays service health and oracle metrics |

## Market Lifecycle

The sequence below shows the full lifecycle of a market, from creation through payout claim.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant FE as Frontend
    participant API as Indexer API<br/>(server.js)
    participant RPC as Soroban RPC
    participant MC as Market Contract
    participant Oracle as Oracle Daemon
    participant Council as Council Voters
    participant IDX as Indexer<br/>(indexer.js)
    participant DB as PostgreSQL / Redis

    User->>FE: Create market
    FE->>RPC: create_market
    RPC->>MC: invoke create_market
    MC-->>RPC: market created event
    RPC-->>IDX: poll getEvents
    IDX->>DB: persist market + publish event
    DB-->>API: pub/sub notification
    API-->>FE: SSE market update

    User->>FE: Place bet
    FE->>RPC: place_bet
    RPC->>MC: invoke place_bet
    MC-->>RPC: bet placed event
    RPC-->>IDX: poll getEvents
    IDX->>DB: persist bet + publish update
    DB-->>API: pub/sub notification
    API-->>FE: SSE bet update

    Oracle->>Oracle: fetch external data via adapters
    Oracle->>RPC: submit_outcome
    RPC->>MC: invoke submit_outcome
    MC-->>RPC: outcome submitted event
    RPC-->>IDX: poll getEvents
    IDX->>DB: persist outcome + publish update
    DB-->>API: pub/sub notification
    API-->>FE: SSE outcome update

    User->>FE: Challenge outcome
    FE->>RPC: challenge_outcome
    RPC->>MC: invoke challenge_outcome
    MC-->>RPC: challenge opened event
    RPC-->>IDX: poll getEvents
    IDX->>DB: persist challenge + publish update
    DB-->>API: pub/sub notification
    API-->>FE: SSE challenge update

    Council->>RPC: council vote
    RPC->>MC: invoke vote
    MC-->>RPC: vote recorded event
    RPC-->>IDX: poll getEvents
    IDX->>DB: persist vote + publish update
    DB-->>API: pub/sub notification
    API-->>FE: SSE vote update

    Oracle->>RPC: finalize_outcome
    RPC->>MC: invoke finalize_outcome
    MC-->>RPC: outcome finalized event
    RPC-->>IDX: poll getEvents
    IDX->>DB: persist finalization + publish update
    DB-->>API: pub/sub notification
    API-->>FE: SSE finalized update

    User->>FE: Claim payout
    FE->>RPC: claim_payout
    RPC->>MC: invoke claim_payout
    MC-->>RPC: payout claimed event
    RPC-->>IDX: poll getEvents
    IDX->>DB: persist payout + publish update
    DB-->>API: pub/sub notification
    API-->>FE: SSE payout update
```

## Canonical Ports

| Port | Service | Notes |
| --- | --- | --- |
| `5173` | Frontend (dev) | Vite dev server |
| `3000` | Frontend (prod) | Production build served by static server |
| `3001` | Indexer / API | REST + SSE endpoints (`indexer/src/server.js`) |
| `8081` | Oracle health / metrics | Health and Prometheus-style metrics endpoint |
| `3005` | Status page | Public status dashboard |
| `5432` | PostgreSQL | Primary datastore |
| `6379` | Redis | Pub/sub and caching |
| `8000` | Local Soroban RPC | Local development Stellar/Soroban node |

## Redis Pub/Sub Channels

The indexer publishes real-time updates to Redis, which the API server subscribes to and forwards to clients over SSE.

### `indexer/src/redisPubSub.js`

Handles generic event fan-out from the indexer to API subscribers. Channels are namespaced by event type so that SSE clients can subscribe to specific streams (e.g. contract events, ledger updates).

### `indexer/src/marketPubSub.js`

Handles market-scoped updates. Channels are keyed by market identifier so that clients viewing a specific market receive only updates relevant to that market (bets, outcome submissions, challenges, votes, finalization, payouts).

> Channel names are defined as constants in the respective source files. When adding a new event type, register the channel in the appropriate module and subscribe to it in `indexer/src/server.js`.

## Data Flow Summary

1. **On-chain activity** — Users and the oracle daemon submit transactions to the Soroban contracts via Soroban RPC.
2. **Indexing** — `indexer/src/indexer.js` polls Soroban RPC for contract events and persists derived state to PostgreSQL.
3. **Fan-out** — The indexer publishes event and market updates to Redis via `redisPubSub.js` and `marketPubSub.js`.
4. **API delivery** — `indexer/src/server.js` subscribes to Redis channels and serves REST responses plus SSE streams on port `3001`.
5. **Presentation** — The React frontend consumes the REST/SSE API; the status page consumes health/metrics from the oracle daemon (`:8081`) and API status.
6. **Oracle loop** — `oracle/src/daemon.js` pulls external data through `oracle/src/adapters/*` and submits/finalizes outcomes on-chain, closing the loop back into step 1.
</｜｜DSML｜｜ parameter>
</｜｜DSML｜｜ invoke>
</｜｜DSML｜｜ calls>