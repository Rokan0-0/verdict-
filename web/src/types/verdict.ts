export type MarketStatus = 0 | 1 | 2 | 3;
export type Outcome = 0 | 1 | 2 | 3;

export const STATUS_OPEN: MarketStatus = 0;
export const STATUS_PROPOSED: MarketStatus = 1;
export const STATUS_DISPUTED: MarketStatus = 2;
export const STATUS_RESOLVED: MarketStatus = 3;

export const OUTCOME_UNRESOLVED: Outcome = 0;
export const OUTCOME_YES: Outcome = 1;
export const OUTCOME_NO: Outcome = 2;
export const OUTCOME_INVALID: Outcome = 3;

export const UGNOT_PER_GNOT = 1_000_000;
export const MIN_INITIAL_LIQUIDITY = 100_000;
export const DEFAULT_BOND_AMOUNT = 1_000_000;
export const ARBITER_TIMEOUT_SEC = 7 * 86400;

export interface MarketView {
  id: number;
  question: string;
  description: string;
  category: string;
  creator: string;
  createdAt: number;
  closeTime: number;
  disputeWindow: number;
  bondAmount: number;
  status: MarketStatus;
  statusLabel: string;
  reserveYes: number;
  reserveNo: number;
  totalLP: number;
  feeBps: number;
  yesProbBps: number;
  noProbBps: number;
  collateral: number;
  feePool: number;
  totalYesOut: number;
  totalNoOut: number;
  totalVolume: number;
  tradeCount: number;
  proposedOutcome: Outcome;
  proposer: string;
  proposedAt: number;
  disputeDeadline: number;
  proposerBond: number;
  disputer: string;
  disputedAt: number;
  disputerBond: number;
  finalOutcome: Outcome;
  finalOutcomeLabel: string;
  resolvedAt: number;
  arbiterQuorum: number;
  yesVotes: number;
  noVotes: number;
  invalidVotes: number;
  remainingLP: number;
  remainingWinShares: number;
}

export interface PositionView {
  marketId: number;
  address: string;
  yesShares: number;
  noShares: number;
  lpShares: number;
  pendingFees: number;
  estClaimable: number;
  claimed: boolean;
}

export interface PricePointView {
  timestamp: number;
  yesProbBps: number;
  volume: number;
}

export interface ProtocolStats {
  admin: string;
  realmAddress: string;
  marketCount: number;
  resolvedMarketCount: number;
  totalCollateral: number;
  totalFeePool: number;
  totalActiveBonds: number;
  totalClaimableBonds: number;
  protocolDustPool: number;
  vaultBalance: number;
  totalVolume: number;
  totalTrades: number;
  defaultBond: number;
  arbiterCount: number;
  arbiterQuorum: number;
}

export interface NetworkConfig {
  chainId: string;
  rpcUrl: string;
  realmPath: string;
  gnowebBase: string;
}

export type AppMode = "demo" | "live";

export const DEFAULT_NETWORK: NetworkConfig = {
  chainId: "onyx-1",
  rpcUrl: "https://rpc.onyx.testnets.gno.land:443",
  realmPath: "gno.land/r/nym-verdict001/verdict",
  gnowebBase: "https://onyx.testnets.gno.land",
};
