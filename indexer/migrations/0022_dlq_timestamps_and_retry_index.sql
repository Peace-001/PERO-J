-- Normalize legacy naive timestamps as UTC and consolidate the DLQ error field.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'checkpoint_state'
      AND column_name = 'updated_at' AND data_type = 'timestamp without time zone'
  ) THEN
    ALTER TABLE checkpoint_state ALTER COLUMN updated_at TYPE TIMESTAMPTZ
      USING updated_at AT TIME ZONE 'UTC';
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'dlq_events'
      AND column_name = 'created_at' AND data_type = 'timestamp without time zone'
  ) THEN
    ALTER TABLE dlq_events ALTER COLUMN created_at TYPE TIMESTAMPTZ
      USING created_at AT TIME ZONE 'UTC';
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'dlq_events'
      AND column_name = 'next_retry_at' AND data_type = 'timestamp without time zone'
  ) THEN
    ALTER TABLE dlq_events ALTER COLUMN next_retry_at TYPE TIMESTAMPTZ
      USING next_retry_at AT TIME ZONE 'UTC';
  END IF;
END $$;

ALTER TABLE dlq_events ADD COLUMN IF NOT EXISTS error_message TEXT;
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'dlq_events'
      AND column_name = 'error'
  ) THEN
    UPDATE dlq_events SET error_message = COALESCE(error_message, error);
    ALTER TABLE dlq_events DROP COLUMN error;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_dlq_events_pending_retry
  ON dlq_events (next_retry_at, id) WHERE NOT resolved;
