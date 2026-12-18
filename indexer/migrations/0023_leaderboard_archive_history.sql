-- Rebuild leaderboard from retained current and archived bets.
DROP MATERIALIZED VIEW IF EXISTS mv_leaderboard_ranks CASCADE;
CREATE MATERIALIZED VIEW mv_leaderboard_ranks AS
  SELECT bettor, COUNT(*) AS bet_count,
         COALESCE(SUM(net_amount), 0) AS points,
         RANK() OVER (ORDER BY COALESCE(SUM(net_amount), 0) DESC) AS rank
    FROM bets_all GROUP BY bettor;
CREATE UNIQUE INDEX idx_mv_leaderboard_ranks_bettor ON mv_leaderboard_ranks (bettor);
CREATE INDEX idx_mv_leaderboard_ranks_rank ON mv_leaderboard_ranks (rank, bettor);

CREATE OR REPLACE FUNCTION refresh_leaderboard() RETURNS VOID AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_leaderboard_ranks;
END;
$$ LANGUAGE plpgsql;
