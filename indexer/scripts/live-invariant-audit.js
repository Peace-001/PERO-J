import { readFile } from "node:fs/promises";
import pg from "pg";
import {
  Account, Address, Contract, TransactionBuilder, rpc, scValToNative,
} from "@stellar/stellar-sdk";

const fields = ["unclaimed_pools", "accumulated_fees", "escrowed_bonds"];

async function readLiabilities(databaseUrl, sqlFile, marketId) {
  const sql = await readFile(sqlFile, "utf8");
  const client = new pg.Client({
    connectionString: databaseUrl,
    statement_timeout: 20_000,
    connectionTimeoutMillis: 5_000,
  });
  await client.connect();
  try {
    await client.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const { rows } = await client.query(sql, [marketId]);
    if (rows.length !== 1) throw new Error("Liability query must return exactly one row");
    return Object.fromEntries(fields.map((field) => {
      const value = rows[0][field];
      if (typeof value !== "string" || !/^[0-9]+$/.test(value)) {
        throw new Error(`Liability column ${field} must be a nonnegative integer returned as text`);
      }
      return [field, BigInt(value)];
    }));
  } finally {
    await client.end();
  }
}

async function readBalance(url, passphrase, source, tokenId, marketId) {
  const server = new rpc.Server(url, { timeout: 20_000 });
  const tx = new TransactionBuilder(new Account(source, "0"), {
    fee: "100",
    networkPassphrase: passphrase,
  }).addOperation(new Contract(tokenId).call("balance", new Address(marketId).toScVal()))
    .setTimeout(30)
    .build();
  const simulation = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(simulation) || !simulation.result) {
    throw new Error("Unable to simulate the token balance lookup");
  }
  const balance = scValToNative(simulation.result.retval);
  if (typeof balance !== "bigint" || balance < 0n) {
    throw new Error("Token balance must be a nonnegative integer");
  }
  return balance;
}

export async function auditLive(env = process.env) {
  const keys = [
    "DATABASE_URL", "SOROBAN_RPC_URL", "NETWORK_PASSPHRASE", "OPERATIONAL_ACCOUNT",
    "PERO_MARKET_CONTRACT_ID", "TOKEN_CONTRACT_ID", "INVARIANT_LIABILITIES_SQL",
  ];
  for (const key of keys) {
    if (!env[key]?.trim()) throw new Error(`Missing required environment variable ${key}`);
  }
  const marketId = env.PERO_MARKET_CONTRACT_ID;
  const liabilities = await readLiabilities(env.DATABASE_URL, env.INVARIANT_LIABILITIES_SQL, marketId);
  const balance = await readBalance(env.SOROBAN_RPC_URL, env.NETWORK_PASSPHRASE,
    env.OPERATIONAL_ACCOUNT, env.TOKEN_CONTRACT_ID, marketId);
  const expected = Object.values(liabilities).reduce((sum, value) => sum + value, 0n);
  return {
    status: balance < expected ? "insolvent" : "solvent",
    marketId,
    actualBalance: balance.toString(),
    expectedLiabilities: expected.toString(),
    delta: (balance - expected).toString(),
    liabilities: Object.fromEntries(Object.entries(liabilities).map(([key, value]) => [key, value.toString()])),
  };
}
