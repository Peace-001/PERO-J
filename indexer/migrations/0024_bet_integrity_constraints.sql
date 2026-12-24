DO $$ BEGIN
  IF to_regclass('public.bets') IS NOT NULL THEN
    ALTER TABLE bets ADD CONSTRAINT bets_amount_positive CHECK (gross_amount > 0 AND net_amount >= 0);
    ALTER TABLE bets ADD CONSTRAINT bets_market_fk FOREIGN KEY (market_id) REFERENCES markets(id) NOT VALID;
    ALTER TABLE bets VALIDATE CONSTRAINT bets_market_fk;
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
