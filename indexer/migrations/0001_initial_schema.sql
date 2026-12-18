-- Initial core tables for databases bootstrapped from SQL migrations.
CREATE TABLE IF NOT EXISTS events (
  seq BIGSERIAL PRIMARY KEY, contract_id TEXT NOT NULL, function TEXT NOT NULL,
  ledger BIGINT NOT NULL, tx_hash TEXT, description TEXT NOT NULL,
  raw_topics JSONB, raw_data TEXT, sac_asset TEXT, onchain_seq BIGINT,
  event_addresses TEXT[] DEFAULT ARRAY[]::TEXT[], created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS contracts (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT,
  functions JSONB, registered_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS indexer_state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS markets (
  id TEXT PRIMARY KEY, contract_id TEXT NOT NULL,
  oracle_state TEXT NOT NULL DEFAULT 'pending', outcome TEXT,
  slug TEXT, category TEXT, params JSONB NOT NULL DEFAULT '{}'::jsonb,
  ends_at TIMESTAMPTZ, status TEXT NOT NULL DEFAULT 'open',
  challenge_deadline TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS bets (
  tx_hash TEXT NOT NULL, event_index INTEGER NOT NULL,
  market_id TEXT NOT NULL REFERENCES markets(id), bettor VARCHAR(56) NOT NULL,
  is_yes BOOLEAN NOT NULL, gross_amount NUMERIC NOT NULL, net_amount NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY (tx_hash, event_index)
);
CREATE TABLE IF NOT EXISTS oracle_submissions (
  id BIGSERIAL PRIMARY KEY, market_id TEXT NOT NULL, submitter TEXT NOT NULL,
  outcome TEXT NOT NULL, ledger BIGINT NOT NULL, tx_hash TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW(), status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS oracle_disputes (
  id BIGSERIAL PRIMARY KEY, submission_id BIGINT NOT NULL REFERENCES oracle_submissions(id),
  market_id TEXT NOT NULL, disputer TEXT NOT NULL, reason TEXT, ledger BIGINT NOT NULL,
  tx_hash TEXT, timestamp TIMESTAMPTZ DEFAULT NOW(), created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_events_contract ON events(contract_id);
CREATE INDEX IF NOT EXISTS idx_events_function ON events(function);
CREATE INDEX IF NOT EXISTS idx_events_ledger ON events(ledger);
CREATE INDEX IF NOT EXISTS idx_markets_status_ends_at ON markets(status, ends_at);
