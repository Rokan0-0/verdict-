import type {
  MarketStatus,
  MarketView,
  NetworkConfig,
  Outcome,
  PositionView,
  PricePointView,
  ProtocolStats,
} from "../types/verdict";

interface RawTypedValue {
  T?: { "@type"?: string; value?: string };
  V?: {
    "@type"?: string;
    value?: string | boolean;
    Fields?: RawTypedValue[];
    Base?: { List?: RawTypedValue[] };
    List?: RawTypedValue[];
  };
  N?: string;
}

function base64EncodeUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64DecodeBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function decodeSignedNum(tv: RawTypedValue | undefined): number {
  if (!tv) return 0;
  if (tv.N) {
    const bytes = base64DecodeBytes(tv.N);
    if (bytes.length >= 8) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return Number(view.getBigInt64(0, true));
    }
    if (bytes.length > 0) {
      let v = 0;
      for (let i = bytes.length - 1; i >= 0; i--) {
        v = v * 256 + bytes[i];
      }
      return v;
    }
  }
  if (typeof tv.V?.value === "string") {
    const n = Number(tv.V.value);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function decodeUnsignedNum(tv: RawTypedValue | undefined): number {
  if (!tv) return 0;
  if (tv.N) {
    const bytes = base64DecodeBytes(tv.N);
    if (bytes.length >= 8) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return Number(view.getBigUint64(0, true));
    }
    let v = 0;
    for (let i = bytes.length - 1; i >= 0; i--) {
      v = v * 256 + bytes[i];
    }
    return v;
  }
  if (typeof tv.V?.value === "string") {
    const n = Number(tv.V.value);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function decodeBool(tv: RawTypedValue | undefined): boolean {
  if (!tv) return false;
  if (typeof tv.V?.value === "boolean") return tv.V.value;
  if (tv.N) {
    const bytes = base64DecodeBytes(tv.N);
    return bytes.some((b) => b !== 0);
  }
  return false;
}

function decodeString(tv: RawTypedValue | undefined): string {
  if (!tv?.V) return "";
  return typeof tv.V.value === "string" ? tv.V.value : "";
}

function decodeSlice(tv: RawTypedValue | undefined): RawTypedValue[] {
  if (!tv?.V) return [];
  return tv.V.Base?.List ?? tv.V.List ?? [];
}

function decodeMarketView(tv: RawTypedValue): MarketView {
  const f = tv.V?.Fields ?? [];
  return {
    id: decodeUnsignedNum(f[0]),
    question: decodeString(f[1]),
    description: decodeString(f[2]),
    category: decodeString(f[3]),
    creator: decodeString(f[4]),
    createdAt: decodeSignedNum(f[5]),
    closeTime: decodeSignedNum(f[6]),
    disputeWindow: decodeSignedNum(f[7]),
    bondAmount: decodeSignedNum(f[8]),
    status: decodeUnsignedNum(f[9]) as MarketStatus,
    statusLabel: decodeString(f[10]),
    reserveYes: decodeSignedNum(f[11]),
    reserveNo: decodeSignedNum(f[12]),
    totalLP: decodeSignedNum(f[13]),
    feeBps: decodeSignedNum(f[14]),
    yesProbBps: decodeSignedNum(f[15]),
    noProbBps: decodeSignedNum(f[16]),
    collateral: decodeSignedNum(f[17]),
    feePool: decodeSignedNum(f[18]),
    totalYesOut: decodeSignedNum(f[19]),
    totalNoOut: decodeSignedNum(f[20]),
    totalVolume: decodeSignedNum(f[21]),
    tradeCount: decodeSignedNum(f[22]),
    proposedOutcome: decodeUnsignedNum(f[23]) as Outcome,
    proposer: decodeString(f[24]),
    proposedAt: decodeSignedNum(f[25]),
    disputeDeadline: decodeSignedNum(f[26]),
    proposerBond: decodeSignedNum(f[27]),
    disputer: decodeString(f[28]),
    disputedAt: decodeSignedNum(f[29]),
    disputerBond: decodeSignedNum(f[30]),
    finalOutcome: decodeUnsignedNum(f[31]) as Outcome,
    finalOutcomeLabel: decodeString(f[32]),
    resolvedAt: decodeSignedNum(f[33]),
    arbiterQuorum: decodeSignedNum(f[34]),
    yesVotes: decodeSignedNum(f[35]),
    noVotes: decodeSignedNum(f[36]),
    invalidVotes: decodeSignedNum(f[37]),
    remainingLP: decodeSignedNum(f[38]),
    remainingWinShares: decodeSignedNum(f[39]),
  };
}

function decodePositionView(tv: RawTypedValue): PositionView {
  const f = tv.V?.Fields ?? [];
  return {
    marketId: decodeUnsignedNum(f[0]),
    address: decodeString(f[1]),
    yesShares: decodeSignedNum(f[2]),
    noShares: decodeSignedNum(f[3]),
    lpShares: decodeSignedNum(f[4]),
    pendingFees: decodeSignedNum(f[5]),
    estClaimable: decodeSignedNum(f[6]),
    claimed: decodeBool(f[7]),
  };
}

function decodePricePointView(tv: RawTypedValue): PricePointView {
  const f = tv.V?.Fields ?? [];
  return {
    timestamp: decodeSignedNum(f[0]),
    yesProbBps: decodeSignedNum(f[1]),
    volume: decodeSignedNum(f[2]),
  };
}

function decodeProtocolStats(tv: RawTypedValue): ProtocolStats {
  const f = tv.V?.Fields ?? [];
  return {
    admin: decodeString(f[0]),
    realmAddress: decodeString(f[1]),
    marketCount: decodeSignedNum(f[2]),
    resolvedMarketCount: decodeSignedNum(f[3]),
    totalCollateral: decodeSignedNum(f[4]),
    totalFeePool: decodeSignedNum(f[5]),
    totalActiveBonds: decodeSignedNum(f[6]),
    totalClaimableBonds: decodeSignedNum(f[7]),
    protocolDustPool: decodeSignedNum(f[8]),
    vaultBalance: decodeSignedNum(f[9]),
    totalVolume: decodeSignedNum(f[10]),
    totalTrades: decodeSignedNum(f[11]),
    defaultBond: decodeSignedNum(f[12]),
    arbiterCount: decodeSignedNum(f[13]),
    arbiterQuorum: decodeSignedNum(f[14]),
  };
}

async function queryEvalJson(
  net: NetworkConfig,
  expr: string
): Promise<RawTypedValue[]> {
  const payload = `${net.realmPath}.${expr}`;
  const res = await fetch(net.rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "abci_query",
      params: {
        path: "vm/qeval_json",
        data: base64EncodeUtf8(payload),
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`RPC HTTP ${res.status}`);
  }
  const json = await res.json();
  const base = json?.result?.response?.ResponseBase ?? json?.result?.response;
  if (!base) {
    throw new Error("Malformed ABCI response");
  }
  if (base.Error) {
    throw new Error(base.Log || JSON.stringify(base.Error));
  }
  const dataB64: string | undefined = base.Data ?? base.value;
  if (!dataB64) {
    throw new Error("Empty vm/qeval_json response");
  }
  const decoded = new TextDecoder().decode(base64DecodeBytes(dataB64));
  const parsed = JSON.parse(decoded) as { results?: RawTypedValue[] };
  return parsed.results ?? [];
}

export async function fetchStats(net: NetworkConfig): Promise<ProtocolStats> {
  const [res] = await queryEvalJson(net, "GetStats()");
  return decodeProtocolStats(res);
}

export async function fetchMarkets(
  net: NetworkConfig,
  offset = 0,
  limit = 50
): Promise<MarketView[]> {
  const [res] = await queryEvalJson(net, `ListMarkets(${offset}, ${limit})`);
  return decodeSlice(res).map(decodeMarketView);
}

export async function fetchMarket(
  net: NetworkConfig,
  marketId: number
): Promise<MarketView | null> {
  const [mv, ok] = await queryEvalJson(net, `GetMarket(${marketId})`);
  if (!decodeBool(ok)) return null;
  return decodeMarketView(mv);
}

export async function fetchPosition(
  net: NetworkConfig,
  marketId: number,
  addr: string
): Promise<PositionView> {
  const [res] = await queryEvalJson(net, `GetPosition(${marketId}, "${addr}")`);
  return decodePositionView(res);
}

export async function fetchPriceHistory(
  net: NetworkConfig,
  marketId: number
): Promise<PricePointView[]> {
  const [res] = await queryEvalJson(net, `GetPriceHistory(${marketId})`);
  return decodeSlice(res).map(decodePricePointView);
}

export async function fetchClaimableBonds(
  net: NetworkConfig,
  addr: string
): Promise<number> {
  const [res] = await queryEvalJson(net, `GetClaimableBonds("${addr}")`);
  return decodeSignedNum(res);
}
