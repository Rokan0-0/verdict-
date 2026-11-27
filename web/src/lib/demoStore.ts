import {
  DEFAULT_BOND_AMOUNT,
  OUTCOME_INVALID,
  OUTCOME_NO,
  OUTCOME_UNRESOLVED,
  OUTCOME_YES,
  STATUS_DISPUTED,
  STATUS_OPEN,
  STATUS_PROPOSED,
  STATUS_RESOLVED,
  type MarketView,
  type Outcome,
  type PositionView,
  type PricePointView,
  type ProtocolStats,
} from "../types/verdict";
import {
  quoteAddLiquidityLocal,
  quoteBuyLocal,
  quoteRemoveLiquidityLocal,
  quoteSellLocal,
} from "./fpmmMath";

export const DEMO_ADDRESS = "g1demo7verdict8trader00000000000000000000";

export interface DemoState {
  markets: MarketView[];
  history: Record<number, PricePointView[]>;
  positions: Record<number, PositionView>;
  claimableBonds: number;
}

export function createInitialDemoState(): DemoState {
  const now = Math.floor(Date.now() / 1000);
  const hour = 3600;
  const day = 86400;

  const markets: MarketView[] = [
    {
      id: 1,
      question: "Will Gno.land mainnet launch with >50 active validators?",
      description:
        "Resolves YES if gnoland-1 genesis or block 100 validator set has strictly more than 50 active bonded validators in r/sys/validators/v0.",
      category: "Ecosystem",
      creator: "g1alice99verdict000000000000000000000001",
      createdAt: now - 5 * day,
      closeTime: now + 18 * day,
      disputeWindow: 3600,
      bondAmount: DEFAULT_BOND_AMOUNT,
      status: STATUS_OPEN,
      statusLabel: "OPEN",
      reserveYes: 12_400_000,
      reserveNo: 23_150_000,
      totalLP: 16_800_000,
      feeBps: 100,
      yesProbBps: 6512,
      noProbBps: 3488,
      collateral: 23_500_000,
      feePool: 412_500,
      totalYesOut: 11_100_000,
      totalNoOut: 350_000,
      totalVolume: 41_250_000,
      tradeCount: 34,
      proposedOutcome: OUTCOME_UNRESOLVED,
      proposer: "",
      proposedAt: 0,
      disputeDeadline: 0,
      proposerBond: 0,
      disputer: "",
      disputedAt: 0,
      disputerBond: 0,
      finalOutcome: OUTCOME_UNRESOLVED,
      finalOutcomeLabel: "UNRESOLVED",
      resolvedAt: 0,
      arbiterQuorum: 2,
      yesVotes: 0,
      noVotes: 0,
      invalidVotes: 0,
      remainingLP: 0,
      remainingWinShares: 0,
    },
    {
      id: 2,
      question: "Will BTC close above $120,000 UTC on Dec 31?",
      description:
        "Resolves YES if the Coinbase/Bitstamp daily UTC close on Dec 31 is strictly above $120,000 USD. Otherwise NO.",
      category: "Crypto",
      creator: "g1bob77verdict00000000000000000000000002",
      createdAt: now - 3 * day,
      closeTime: now + 35 * day,
      disputeWindow: 3600,
      bondAmount: DEFAULT_BOND_AMOUNT,
      status: STATUS_OPEN,
      statusLabel: "OPEN",
      reserveYes: 18_900_000,
      reserveNo: 14_200_000,
      totalLP: 16_300_000,
      feeBps: 100,
      yesProbBps: 4290,
      noProbBps: 5710,
      collateral: 19_500_000,
      feePool: 185_000,
      totalYesOut: 600_000,
      totalNoOut: 5_300_000,
      totalVolume: 18_500_000,
      tradeCount: 19,
      proposedOutcome: OUTCOME_UNRESOLVED,
      proposer: "",
      proposedAt: 0,
      disputeDeadline: 0,
      proposerBond: 0,
      disputer: "",
      disputedAt: 0,
      disputerBond: 0,
      finalOutcome: OUTCOME_UNRESOLVED,
      finalOutcomeLabel: "UNRESOLVED",
      resolvedAt: 0,
      arbiterQuorum: 2,
      yesVotes: 0,
      noVotes: 0,
      invalidVotes: 0,
      remainingLP: 0,
      remainingWinShares: 0,
    },
    {
      id: 3,
      question: "Did onyx-1 ship inert code submission policy at genesis?",
      description:
        "Historical verification market checking params/vm:p:code_submission_policy == inert on onyx-1.",
      category: "Governance",
      creator: DEMO_ADDRESS,
      createdAt: now - 6 * day,
      closeTime: now - 2 * day,
      disputeWindow: 3600,
      bondAmount: DEFAULT_BOND_AMOUNT,
      status: STATUS_RESOLVED,
      statusLabel: "RESOLVED",
      reserveYes: 4_100_000,
      reserveNo: 19_200_000,
      totalLP: 8_870_000,
      feeBps: 100,
      yesProbBps: 8240,
      noProbBps: 1760,
      collateral: 12_000_000,
      feePool: 95_000,
      totalYesOut: 7_900_000,
      totalNoOut: 0,
      totalVolume: 9_500_000,
      tradeCount: 12,
      proposedOutcome: OUTCOME_YES,
      proposer: DEMO_ADDRESS,
      proposedAt: now - day,
      disputeDeadline: now - day + 3600,
      proposerBond: 0,
      disputer: "",
      disputedAt: 0,
      disputerBond: 0,
      finalOutcome: OUTCOME_YES,
      finalOutcomeLabel: "YES",
      resolvedAt: now - day + 3600,
      arbiterQuorum: 2,
      yesVotes: 0,
      noVotes: 0,
      invalidVotes: 0,
      remainingLP: 8_870_000,
      remainingWinShares: 7_900_000,
    },
  ];

  const history: Record<number, PricePointView[]> = {
    1: [
      { timestamp: now - 5 * day, yesProbBps: 5000, volume: 0 },
      { timestamp: now - 4 * day, yesProbBps: 5420, volume: 6_200_000 },
      { timestamp: now - 3 * day, yesProbBps: 5210, volume: 12_800_000 },
      { timestamp: now - 2 * day, yesProbBps: 5980, volume: 24_500_000 },
      { timestamp: now - day, yesProbBps: 6340, volume: 35_100_000 },
      { timestamp: now - 2 * hour, yesProbBps: 6512, volume: 41_250_000 },
    ],
    2: [
      { timestamp: now - 3 * day, yesProbBps: 5000, volume: 0 },
      { timestamp: now - 2 * day, yesProbBps: 4720, volume: 4_100_000 },
      { timestamp: now - day, yesProbBps: 4410, volume: 11_400_000 },
      { timestamp: now - 3 * hour, yesProbBps: 4290, volume: 18_500_000 },
    ],
    3: [
      { timestamp: now - 6 * day, yesProbBps: 5000, volume: 0 },
      { timestamp: now - 4 * day, yesProbBps: 6850, volume: 3_800_000 },
      { timestamp: now - 3 * day, yesProbBps: 8240, volume: 9_500_000 },
    ],
  };

  const positions: Record<number, PositionView> = {
    1: {
      marketId: 1,
      address: DEMO_ADDRESS,
      yesShares: 1_850_000,
      noShares: 0,
      lpShares: 0,
      pendingFees: 0,
      estClaimable: 0,
      claimed: false,
    },
    3: {
      marketId: 3,
      address: DEMO_ADDRESS,
      yesShares: 1_450_000,
      noShares: 0,
      lpShares: 2_000_000,
      pendingFees: 21_420,
      estClaimable: 2_395_828,
      claimed: false,
    },
  };

  return {
    markets,
    history,
    positions,
    claimableBonds: DEFAULT_BOND_AMOUNT,
  };
}

export function computeDemoStats(state: DemoState): ProtocolStats {
  let totalCollateral = 0;
  let totalFeePool = 0;
  let totalActiveBonds = 0;
  let totalVolume = 0;
  let totalTrades = 0;
  let resolvedMarketCount = 0;

  for (const m of state.markets) {
    totalCollateral += m.collateral;
    totalFeePool += m.feePool;
    totalActiveBonds += m.proposerBond + m.disputerBond;
    totalVolume += m.totalVolume;
    totalTrades += m.tradeCount;
    if (m.status === STATUS_RESOLVED) resolvedMarketCount++;
  }

  return {
    admin: "g1alice99verdict000000000000000000000001",
    realmAddress: "g1verdict0000000000000000000000000000000",
    marketCount: state.markets.length,
    resolvedMarketCount,
    totalCollateral,
    totalFeePool,
    totalActiveBonds,
    totalClaimableBonds: state.claimableBonds,
    protocolDustPool: 0,
    vaultBalance: totalCollateral + totalFeePool + totalActiveBonds + state.claimableBonds,
    totalVolume,
    totalTrades,
    defaultBond: DEFAULT_BOND_AMOUNT,
    arbiterCount: 3,
    arbiterQuorum: 2,
  };
}

export function applyDemoBuy(
  state: DemoState,
  marketId: number,
  buyYes: boolean,
  grossUgnot: number
): DemoState {
  const m = state.markets.find((x) => x.id === marketId);
  if (!m) throw new Error("Market not found");
  const q = quoteBuyLocal(m.reserveYes, m.reserveNo, m.feeBps, buyYes, grossUgnot);
  if (!q) throw new Error("Invalid buy quote");

  const rNAdded = buyYes ? m.reserveNo + q.netCollateral : m.reserveYes + q.netCollateral;
  const k = BigInt(m.reserveYes) * BigInt(m.reserveNo);
  const newOther = Number((k + BigInt(rNAdded) - 1n) / BigInt(rNAdded));

  const nextMarket: MarketView = {
    ...m,
    reserveYes: buyYes ? newOther : m.reserveYes + q.netCollateral,
    reserveNo: buyYes ? m.reserveNo + q.netCollateral : newOther,
    collateral: m.collateral + q.netCollateral,
    feePool: m.feePool + q.fee,
    totalYesOut: buyYes ? m.totalYesOut + q.sharesOut : m.totalYesOut,
    totalNoOut: buyYes ? m.totalNoOut : m.totalNoOut + q.sharesOut,
    totalVolume: m.totalVolume + grossUgnot,
    tradeCount: m.tradeCount + 1,
    yesProbBps: q.newYesProbBps,
    noProbBps: 10_000 - q.newYesProbBps,
  };

  const prevPos = state.positions[marketId] ?? {
    marketId,
    address: DEMO_ADDRESS,
    yesShares: 0,
    noShares: 0,
    lpShares: 0,
    pendingFees: 0,
    estClaimable: 0,
    claimed: false,
  };

  const nextPos: PositionView = {
    ...prevPos,
    yesShares: buyYes ? prevPos.yesShares + q.sharesOut : prevPos.yesShares,
    noShares: buyYes ? prevPos.noShares : prevPos.noShares + q.sharesOut,
  };

  const now = Math.floor(Date.now() / 1000);
  const prevHist = state.history[marketId] ?? [];

  return {
    ...state,
    markets: state.markets.map((x) => (x.id === marketId ? nextMarket : x)),
    positions: { ...state.positions, [marketId]: nextPos },
    history: {
      ...state.history,
      [marketId]: [
        ...prevHist,
        { timestamp: now, yesProbBps: q.newYesProbBps, volume: nextMarket.totalVolume },
      ],
    },
  };
}

export function applyDemoSell(
  state: DemoState,
  marketId: number,
  sellYes: boolean,
  sharesIn: number
): DemoState {
  const m = state.markets.find((x) => x.id === marketId);
  const pos = state.positions[marketId];
  if (!m || !pos) throw new Error("No position in market");
  if (sellYes && pos.yesShares < sharesIn) throw new Error("Insufficient YES shares");
  if (!sellYes && pos.noShares < sharesIn) throw new Error("Insufficient NO shares");

  const q = quoteSellLocal(m.reserveYes, m.reserveNo, m.feeBps, sellYes, sharesIn);
  if (!q) throw new Error("Invalid sell quote");

  const nextMarket: MarketView = {
    ...m,
    reserveYes: sellYes ? m.reserveYes + sharesIn - q.grossCollateral : m.reserveYes - q.grossCollateral,
    reserveNo: sellYes ? m.reserveNo - q.grossCollateral : m.reserveNo + sharesIn - q.grossCollateral,
    collateral: m.collateral - q.grossCollateral,
    feePool: m.feePool + q.fee,
    totalYesOut: sellYes ? m.totalYesOut - sharesIn : m.totalYesOut,
    totalNoOut: sellYes ? m.totalNoOut : m.totalNoOut - sharesIn,
    totalVolume: m.totalVolume + q.grossCollateral,
    tradeCount: m.tradeCount + 1,
    yesProbBps: q.newYesProbBps,
    noProbBps: 10_000 - q.newYesProbBps,
  };

  const nextPos: PositionView = {
    ...pos,
    yesShares: sellYes ? pos.yesShares - sharesIn : pos.yesShares,
    noShares: sellYes ? pos.noShares : pos.noShares - sharesIn,
  };

  const now = Math.floor(Date.now() / 1000);
  const prevHist = state.history[marketId] ?? [];

  return {
    ...state,
    markets: state.markets.map((x) => (x.id === marketId ? nextMarket : x)),
    positions: { ...state.positions, [marketId]: nextPos },
    history: {
      ...state.history,
      [marketId]: [
        ...prevHist,
        { timestamp: now, yesProbBps: q.newYesProbBps, volume: nextMarket.totalVolume },
      ],
    },
  };
}

export function applyDemoAddLP(
  state: DemoState,
  marketId: number,
  collateralUgnot: number
): DemoState {
  const m = state.markets.find((x) => x.id === marketId);
  if (!m) throw new Error("Market not found");
  const q = quoteAddLiquidityLocal(m.reserveYes, m.reserveNo, m.totalLP, collateralUgnot);
  if (!q) throw new Error("Invalid add-liquidity quote");

  const addYes = collateralUgnot - (q.refundSide === "YES" ? q.refundShares : 0);
  const addNo = collateralUgnot - (q.refundSide === "NO" ? q.refundShares : 0);

  const nextMarket: MarketView = {
    ...m,
    reserveYes: m.reserveYes + addYes,
    reserveNo: m.reserveNo + addNo,
    totalLP: m.totalLP + q.lpMinted,
    collateral: m.collateral + collateralUgnot,
    totalYesOut: m.totalYesOut + (q.refundSide === "YES" ? q.refundShares : 0),
    totalNoOut: m.totalNoOut + (q.refundSide === "NO" ? q.refundShares : 0),
  };

  const prevPos = state.positions[marketId] ?? {
    marketId,
    address: DEMO_ADDRESS,
    yesShares: 0,
    noShares: 0,
    lpShares: 0,
    pendingFees: 0,
    estClaimable: 0,
    claimed: false,
  };

  const nextPos: PositionView = {
    ...prevPos,
    lpShares: prevPos.lpShares + q.lpMinted,
    yesShares: prevPos.yesShares + (q.refundSide === "YES" ? q.refundShares : 0),
    noShares: prevPos.noShares + (q.refundSide === "NO" ? q.refundShares : 0),
  };

  return {
    ...state,
    markets: state.markets.map((x) => (x.id === marketId ? nextMarket : x)),
    positions: { ...state.positions, [marketId]: nextPos },
  };
}

export function applyDemoRemoveLP(
  state: DemoState,
  marketId: number,
  lpShares: number
): DemoState {
  const m = state.markets.find((x) => x.id === marketId);
  const pos = state.positions[marketId];
  if (!m || !pos || pos.lpShares < lpShares) throw new Error("Insufficient LP shares");

  const q = quoteRemoveLiquidityLocal(m.reserveYes, m.reserveNo, m.totalLP, lpShares);
  if (!q) throw new Error("Invalid remove-liquidity quote");

  const nextMarket: MarketView = {
    ...m,
    reserveYes: m.reserveYes - q.collateralOut - q.yesOut,
    reserveNo: m.reserveNo - q.collateralOut - q.noOut,
    totalLP: m.totalLP - lpShares,
    collateral: m.collateral - q.collateralOut,
    totalYesOut: m.totalYesOut + q.yesOut,
    totalNoOut: m.totalNoOut + q.noOut,
  };

  const nextPos: PositionView = {
    ...pos,
    lpShares: pos.lpShares - lpShares,
    yesShares: pos.yesShares + q.yesOut,
    noShares: pos.noShares + q.noOut,
  };

  return {
    ...state,
    markets: state.markets.map((x) => (x.id === marketId ? nextMarket : x)),
    positions: { ...state.positions, [marketId]: nextPos },
  };
}

export function applyDemoCreateMarket(
  state: DemoState,
  input: {
    question: string;
    description: string;
    category: string;
    closeTimeUnix: number;
    feeBps: number;
    disputeWindowSec: number;
    depositUgnot: number;
  }
): { state: DemoState; marketId: number } {
  const id = state.markets.reduce((max, m) => Math.max(max, m.id), 0) + 1;
  const now = Math.floor(Date.now() / 1000);
  const dw = input.disputeWindowSec || 3600;

  const newMarket: MarketView = {
    id,
    question: input.question.trim(),
    description: input.description.trim(),
    category: input.category.trim(),
    creator: DEMO_ADDRESS,
    createdAt: now,
    closeTime: input.closeTimeUnix,
    disputeWindow: dw,
    bondAmount: DEFAULT_BOND_AMOUNT,
    status: STATUS_OPEN,
    statusLabel: "OPEN",
    reserveYes: input.depositUgnot,
    reserveNo: input.depositUgnot,
    totalLP: input.depositUgnot,
    feeBps: input.feeBps,
    yesProbBps: 5000,
    noProbBps: 5000,
    collateral: input.depositUgnot,
    feePool: 0,
    totalYesOut: 0,
    totalNoOut: 0,
    totalVolume: 0,
    tradeCount: 0,
    proposedOutcome: OUTCOME_UNRESOLVED,
    proposer: "",
    proposedAt: 0,
    disputeDeadline: 0,
    proposerBond: 0,
    disputer: "",
    disputedAt: 0,
    disputerBond: 0,
    finalOutcome: OUTCOME_UNRESOLVED,
    finalOutcomeLabel: "UNRESOLVED",
    resolvedAt: 0,
    arbiterQuorum: 2,
    yesVotes: 0,
    noVotes: 0,
    invalidVotes: 0,
    remainingLP: 0,
    remainingWinShares: 0,
  };

  const pos: PositionView = {
    marketId: id,
    address: DEMO_ADDRESS,
    yesShares: 0,
    noShares: 0,
    lpShares: input.depositUgnot,
    pendingFees: 0,
    estClaimable: 0,
    claimed: false,
  };

  return {
    marketId: id,
    state: {
      ...state,
      markets: [newMarket, ...state.markets],
      positions: { ...state.positions, [id]: pos },
      history: {
        ...state.history,
        [id]: [{ timestamp: now, yesProbBps: 5000, volume: 0 }],
      },
    },
  };
}

export function applyDemoResolutionAction(
  state: DemoState,
  action: "propose" | "dispute" | "finalize" | "claim" | "claimBonds",
  marketId?: number,
  outcome?: Outcome
): DemoState {
  if (action === "claimBonds") {
    if (state.claimableBonds <= 0) throw new Error("No claimable bonds");
    return { ...state, claimableBonds: 0 };
  }
  const m = state.markets.find((x) => x.id === marketId);
  if (!m || !marketId) throw new Error("Market not found");
  const now = Math.floor(Date.now() / 1000);

  if (action === "propose" && outcome) {
    const next: MarketView = {
      ...m,
      status: STATUS_PROPOSED,
      statusLabel: "PROPOSED",
      proposedOutcome: outcome,
      proposer: DEMO_ADDRESS,
      proposedAt: now,
      disputeDeadline: now + m.disputeWindow,
      proposerBond: m.bondAmount,
    };
    return {
      ...state,
      markets: state.markets.map((x) => (x.id === marketId ? next : x)),
    };
  }

  if (action === "dispute") {
    const next: MarketView = {
      ...m,
      status: STATUS_DISPUTED,
      statusLabel: "DISPUTED",
      disputer: DEMO_ADDRESS,
      disputedAt: now,
      disputerBond: m.bondAmount,
    };
    return {
      ...state,
      markets: state.markets.map((x) => (x.id === marketId ? next : x)),
    };
  }

  if (action === "finalize") {
    const finalOut = m.proposedOutcome || OUTCOME_INVALID;
    const label =
      finalOut === OUTCOME_YES ? "YES" : finalOut === OUTCOME_NO ? "NO" : "INVALID";
    const next: MarketView = {
      ...m,
      status: STATUS_RESOLVED,
      statusLabel: "RESOLVED",
      finalOutcome: finalOut,
      finalOutcomeLabel: label,
      resolvedAt: now,
      proposerBond: 0,
    };
    return {
      ...state,
      claimableBonds: state.claimableBonds + m.proposerBond,
      markets: state.markets.map((x) => (x.id === marketId ? next : x)),
    };
  }

  if (action === "claim") {
    const pos = state.positions[marketId];
    if (!pos || pos.claimed || pos.estClaimable <= 0) {
      throw new Error("Nothing to claim");
    }
    const nextPos: PositionView = {
      ...pos,
      yesShares: 0,
      noShares: 0,
      lpShares: 0,
      pendingFees: 0,
      estClaimable: 0,
      claimed: true,
    };
    return {
      ...state,
      positions: { ...state.positions, [marketId]: nextPos },
      markets: state.markets.map((x) =>
        x.id === marketId
          ? {
              ...x,
              collateral: Math.max(0, x.collateral - pos.estClaimable),
              feePool: Math.max(0, x.feePool - pos.pendingFees),
            }
          : x
      ),
    };
  }

  return state;
}
