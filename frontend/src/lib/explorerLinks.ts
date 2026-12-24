const EXPLORER_BASE = "https://stellar.expert/explorer";

export type StellarNetwork = "public" | "testnet";

export function getStellarNetwork(): StellarNetwork {
  const raw = (import.meta.env.VITE_STELLAR_NETWORK ?? "").toString().trim().toLowerCase();
  return raw === "public" || raw === "mainnet" ? "public" : "testnet";
}

function explorerBase(): string {
  return `${EXPLORER_BASE}/${getStellarNetwork()}`;
}

export function stellarExpertTxUrl(txHash: string): string {
  return `${explorerBase()}/tx/${txHash}`;
}

export function stellarExpertContractUrl(contractId: string): string {
  return `${explorerBase()}/contract/${contractId}`;
}

export function stellarExpertAccountUrl(accountId: string): string {
  return `${explorerBase()}/account/${accountId}`;
}
