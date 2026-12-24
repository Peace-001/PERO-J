export type OracleState = "open" | "submitted" | "challenged" | "finalized";

export interface Market {
  id: string;
  title: string;
  oracleState: OracleState;
  challengeDeadline: string;
  challengeBondXlm?: number;
  challengeRewardXlm?: number;
  yesPoolXlm?: number;
  noPoolXlm?: number;
  outcome?: string;
  finalizedTxHash?: string;
  finalizedLedger?: number;
}

export interface FinalizeResult {
  txHash: string;
  ledger?: number;
}
