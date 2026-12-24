CREATE TABLE IF NOT EXISTS oracle_consumed_nonces (
  id BIGSERIAL PRIMARY KEY,
  provider_id TEXT NOT NULL,
  nonce TEXT NOT NULL,
  market_id TEXT NOT NULL,
  chain_id BIGINT NOT NULL,
  domain_separator TEXT NOT NULL,
  signed_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT oracle_consumed_nonces_provider_nonce_key UNIQUE (provider_id, nonce)
);

CREATE INDEX IF NOT EXISTS idx_oracle_consumed_nonces_consumed_at
  ON oracle_consumed_nonces (consumed_at);

CREATE OR REPLACE FUNCTION prune_expired_oracle_nonces(p_retention_hours INT DEFAULT 24)
RETURNS BIGINT LANGUAGE plpgsql AS $$
DECLARE deleted_count BIGINT := 0; batch_count BIGINT;
BEGIN
  IF p_retention_hours IS NULL OR p_retention_hours < 24 THEN
    RAISE EXCEPTION 'oracle nonce retention must be at least 24 hours';
  END IF;
  LOOP
    WITH batch AS (
      SELECT ctid FROM oracle_consumed_nonces
      WHERE consumed_at < NOW() - make_interval(hours => p_retention_hours)
      ORDER BY consumed_at LIMIT 5000 FOR UPDATE SKIP LOCKED
    )
    DELETE FROM oracle_consumed_nonces n USING batch b WHERE n.ctid = b.ctid;
    GET DIAGNOSTICS batch_count = ROW_COUNT;
    deleted_count := deleted_count + batch_count;
    EXIT WHEN batch_count = 0;
  END LOOP;
  RETURN deleted_count;
END $$;
