# Live invariant audit

Run `node scripts/verify_invariants.js --live` with the indexer dependencies
available. Set `DATABASE_URL`, `SOROBAN_RPC_URL`, `NETWORK_PASSPHRASE`,
`OPERATIONAL_ACCOUNT` (a public account address), `PERO_MARKET_CONTRACT_ID`,
and `TOKEN_CONTRACT_ID`.

Set `INVARIANT_LIABILITIES_SQL` to a trusted SQL file for the deployed schema.
The statement takes the market contract address as `$1` and returns one row
with text columns `unclaimed_pools`, `accumulated_fees`, and `escrowed_bonds`.
Each column must contain an integer in the token's smallest unit. Use a read-only
database account. The contract balance lookup is simulated without a signing key.

The command emits JSON, with exit code 1 for a balance below liabilities and 2
for an incomplete audit. Compare a caught-up database with the RPC on the same
network. The reads are separate snapshots, so investigate discrepancies before
acting on them.
