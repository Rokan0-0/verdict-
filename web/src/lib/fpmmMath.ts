/**
 * Exact BigInt mirror of gno/p/fpmm fixed-point integer CPMM math.
 * All rounding favors the pool (ceil on division for new reserves / fees)
 * to preserve k_after >= k_before and zero-arbitrage invariants.
 */

const BPS_SCALE = 10_000n;

function ceilDiv(num: bigint, den: bigint): bigint {
  if (num === 0n) return 0n;
  return (num + den - 1n) / den;
}

function sqrtFloor(n: bigint): bigint {
  if (n < 2n) return n;
  let lo = 1n;
  let hi = n;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1n;
    const sq = mid * mid;
    if (sq === n) return mid;
    if (sq < n) lo = mid + 1n;
    else hi = mid - 1n;
  }
  return hi;
}

function sqrtCeil(n: bigint): bigint {
  const f = sqrtFloor(n);
  return f * f < n ? f + 1n : f;
}

export interface LocalBuyQuote {
  fee: number;
  netCollateral: number;
  sharesOut: number;
  newYesProbBps: number;
  priceImpactBps: number;
}

export interface LocalSellQuote {
  grossCollateral: number;
  fee: number;
  collateralOut: number;
  newYesProbBps: number;
}

export interface LocalAddLPQuote {
  lpMinted: number;
  refundShares: number;
  refundSide: "YES" | "NO" | "NONE";
}

export interface LocalRemoveLPQuote {
  collateralOut: number;
  yesOut: number;
  noOut: number;
}

export function quoteBuyLocal(
  reserveYes: number,
  reserveNo: number,
  feeBps: number,
  buyYes: boolean,
  grossCollateral: number
): LocalBuyQuote | null {
  if (grossCollateral <= 0 || reserveYes <= 0 || reserveNo <= 0) return null;

  const rY = BigInt(reserveYes);
  const rN = BigInt(reserveNo);
  const gross = BigInt(grossCollateral);
  const fBps = BigInt(feeBps);

  const fee = ceilDiv(gross * fBps, BPS_SCALE);
  const net = gross - fee;
  if (net <= 0n) return null;

  const k = rY * rN;
  let newY: bigint;
  let newN: bigint;
  let sharesOut: bigint;

  if (buyYes) {
    const rNAdded = rN + net;
    newY = ceilDiv(k, rNAdded);
    const rYPrime = rY + net;
    if (rYPrime <= newY) return null;
    sharesOut = rYPrime - newY;
    newN = rNAdded;
  } else {
    const rYAdded = rY + net;
    newN = ceilDiv(k, rYAdded);
    const rNPrime = rN + net;
    if (rNPrime <= newN) return null;
    sharesOut = rNPrime - newN;
    newY = rYAdded;
  }

  const oldProb = Number((rN * BPS_SCALE) / (rY + rN));
  const newProb = Number((newN * BPS_SCALE) / (newY + newN));

  return {
    fee: Number(fee),
    netCollateral: Number(net),
    sharesOut: Number(sharesOut),
    newYesProbBps: newProb,
    priceImpactBps: Math.abs(newProb - oldProb),
  };
}

export function quoteSellLocal(
  reserveYes: number,
  reserveNo: number,
  feeBps: number,
  sellYes: boolean,
  sharesIn: number
): LocalSellQuote | null {
  if (sharesIn <= 0 || reserveYes <= 0 || reserveNo <= 0) return null;

  const rY = BigInt(reserveYes);
  const rN = BigInt(reserveNo);
  const sIn = BigInt(sharesIn);
  const fBps = BigInt(feeBps);

  // Solve quadratic for c = grossCollateral removed so that:
  // (rIn + sharesIn - c) * (rOther - c) >= k
  const rIn = sellYes ? rY : rN;
  const rOther = sellYes ? rN : rY;
  const a = rIn + sIn;
  const b = a + rOther;
  const disc = b * b - 4n * sIn * rOther;
  const sqrtD = sqrtCeil(disc);
  if (b <= sqrtD) return null;
  const gross = (b - sqrtD) / 2n;
  if (gross <= 0n || gross >= rOther) return null;

  const fee = ceilDiv(gross * fBps, BPS_SCALE);
  if (gross <= fee) return null;
  const out = gross - fee;

  const newY = sellYes ? rY + sIn - gross : rY - gross;
  const newN = sellYes ? rN - gross : rN + sIn - gross;
  const newProb = Number((newN * BPS_SCALE) / (newY + newN));

  return {
    grossCollateral: Number(gross),
    fee: Number(fee),
    collateralOut: Number(out),
    newYesProbBps: newProb,
  };
}

export function quoteAddLiquidityLocal(
  reserveYes: number,
  reserveNo: number,
  totalLP: number,
  collateralIn: number
): LocalAddLPQuote | null {
  if (collateralIn <= 0 || reserveYes <= 0 || reserveNo <= 0 || totalLP <= 0) {
    return null;
  }
  const rY = BigInt(reserveYes);
  const rN = BigInt(reserveNo);
  const tLP = BigInt(totalLP);
  const dep = BigInt(collateralIn);

  if (rY === rN) {
    const lpMinted = (dep * tLP) / rY;
    if (lpMinted <= 0n) return null;
    return { lpMinted: Number(lpMinted), refundShares: 0, refundSide: "NONE" };
  }
  if (rY > rN) {
    const lpMinted = (dep * tLP) / rY;
    const addN = ceilDiv(dep * rN, rY);
    if (lpMinted <= 0n || dep < addN) return null;
    return {
      lpMinted: Number(lpMinted),
      refundShares: Number(dep - addN),
      refundSide: "NO",
    };
  }
  const lpMinted = (dep * tLP) / rN;
  const addY = ceilDiv(dep * rY, rN);
  if (lpMinted <= 0n || dep < addY) return null;
  return {
    lpMinted: Number(lpMinted),
    refundShares: Number(dep - addY),
    refundSide: "YES",
  };
}

export function quoteRemoveLiquidityLocal(
  reserveYes: number,
  reserveNo: number,
  totalLP: number,
  lpBurn: number
): LocalRemoveLPQuote | null {
  if (lpBurn <= 0 || lpBurn > totalLP || totalLP <= 0) return null;
  const rY = BigInt(reserveYes);
  const rN = BigInt(reserveNo);
  const tLP = BigInt(totalLP);
  const burn = BigInt(lpBurn);

  const shareY = (rY * burn) / tLP;
  const shareN = (rN * burn) / tLP;
  const merged = shareY < shareN ? shareY : shareN;
  return {
    collateralOut: Number(merged),
    yesOut: Number(shareY - merged),
    noOut: Number(shareN - merged),
  };
}

export function formatGnot(ugnot: number, decimals = 2): string {
  const gnot = ugnot / 1_000_000;
  return `${gnot.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} GNOT`;
}

export function formatProb(bps: number): string {
  return `${(bps / 100).toFixed(1)}%`;
}

export function shortAddr(addr: string): string {
  if (!addr || addr.length < 14) return addr;
  return `${addr.slice(0, 8)}...${addr.slice(-5)}`;
}

export function formatRelativeTime(targetUnixSec: number): string {
  const diff = targetUnixSec - Math.floor(Date.now() / 1000);
  const abs = Math.abs(diff);
  const suffix = diff >= 0 ? "left" : "ago";
  if (abs < 60) return `${abs}s ${suffix}`;
  if (abs < 3600) return `${Math.floor(abs / 60)}m ${suffix}`;
  if (abs < 86400) return `${Math.floor(abs / 3600)}h ${suffix}`;
  return `${Math.floor(abs / 86400)}d ${suffix}`;
}
