import { useState } from "react";
import {
  ARBITER_TIMEOUT_SEC,
  OUTCOME_INVALID,
  OUTCOME_NO,
  OUTCOME_YES,
  STATUS_DISPUTED,
  STATUS_OPEN,
  STATUS_PROPOSED,
  STATUS_RESOLVED,
  UGNOT_PER_GNOT,
  type MarketView,
  type Outcome,
  type PositionView,
} from "../types/verdict";
import {
  formatGnot,
  formatProb,
  quoteAddLiquidityLocal,
  quoteBuyLocal,
  quoteRemoveLiquidityLocal,
  quoteSellLocal,
} from "../lib/fpmmMath";

type TicketTab = "buy" | "sell" | "liquidity" | "resolve";

interface TradeTicketProps {
  market: MarketView;
  position: PositionView | null;
  busy: boolean;
  onBuy: (buyYes: boolean, grossUgnot: number, minSharesOut: number) => Promise<void>;
  onSell: (sellYes: boolean, sharesIn: number, minCollateralOut: number) => Promise<void>;
  onAddLiquidity: (collateralUgnot: number, minLPMinted: number) => Promise<void>;
  onRemoveLiquidity: (lpShares: number) => Promise<void>;
  onPropose: (outcome: Outcome) => Promise<void>;
  onDispute: () => Promise<void>;
  onFinalize: () => Promise<void>;
  onCastVote: (outcome: Outcome) => Promise<void>;
  onExpireDispute: () => Promise<void>;
  onClaim: () => Promise<void>;
}

export function TradeTicket({
  market,
  position,
  busy,
  onBuy,
  onSell,
  onAddLiquidity,
  onRemoveLiquidity,
  onPropose,
  onDispute,
  onFinalize,
  onCastVote,
  onExpireDispute,
  onClaim,
}: TradeTicketProps) {
  const [tab, setTab] = useState<TicketTab>(
    market.status === STATUS_OPEN ? "buy" : "resolve"
  );
  const [sideYes, setSideYes] = useState(true);
  const [amountGnot, setAmountGnot] = useState("1");
  const [slippagePct, setSlippagePct] = useState("1");
  const [lpMode, setLpMode] = useState<"add" | "remove">("add");

  const parsedUgnot = Math.floor((Number(amountGnot) || 0) * UGNOT_PER_GNOT);
  const slipBps = Math.min(5000, Math.max(0, Math.floor((Number(slippagePct) || 0) * 100)));

  const nowSec = Math.floor(Date.now() / 1000);
  const isTradingOpen = market.status === STATUS_OPEN && nowSec < market.closeTime;

  const buyQuote =
    tab === "buy" && parsedUgnot > 0
      ? quoteBuyLocal(market.reserveYes, market.reserveNo, market.feeBps, sideYes, parsedUgnot)
      : null;

  const sellQuote =
    tab === "sell" && parsedUgnot > 0
      ? quoteSellLocal(market.reserveYes, market.reserveNo, market.feeBps, sideYes, parsedUgnot)
      : null;

  const addLpQuote =
    tab === "liquidity" && lpMode === "add" && parsedUgnot > 0
      ? quoteAddLiquidityLocal(market.reserveYes, market.reserveNo, market.totalLP, parsedUgnot)
      : null;

  const removeLpQuote =
    tab === "liquidity" && lpMode === "remove" && parsedUgnot > 0
      ? quoteRemoveLiquidityLocal(market.reserveYes, market.reserveNo, market.totalLP, parsedUgnot)
      : null;

  const heldShares = sideYes ? position?.yesShares ?? 0 : position?.noShares ?? 0;

  return (
    <div className="ticket-card">
      <div className="ticket-tabs" role="tablist">
        {(["buy", "sell", "liquidity", "resolve"] as TicketTab[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={`ticket-tab ${tab === t ? "active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t === "buy"
              ? "Buy"
              : t === "sell"
              ? "Sell"
              : t === "liquidity"
              ? "Liquidity"
              : "Resolve"}
          </button>
        ))}
      </div>

      {(tab === "buy" || tab === "sell") && (
        <div className="ticket-body">
          <div className="side-toggle">
            <button
              type="button"
              className={`side-btn yes ${sideYes ? "selected" : ""}`}
              onClick={() => setSideYes(true)}
            >
              <span>YES</span>
              <strong className="mono">{formatProb(market.yesProbBps)}</strong>
            </button>
            <button
              type="button"
              className={`side-btn no ${!sideYes ? "selected" : ""}`}
              onClick={() => setSideYes(false)}
            >
              <span>NO</span>
              <strong className="mono">{formatProb(market.noProbBps)}</strong>
            </button>
          </div>

          <label className="field-label">
            <span>{tab === "buy" ? "Spend (GNOT)" : "Shares to sell (GNOT units)"}</span>
            {tab === "sell" && (
              <button
                type="button"
                className="inline-link mono"
                onClick={() => setAmountGnot((heldShares / UGNOT_PER_GNOT).toFixed(4))}
              >
                Max {(heldShares / UGNOT_PER_GNOT).toFixed(2)}
              </button>
            )}
          </label>
          <input
            type="number"
            min="0.001"
            step="0.1"
            className="text-input mono"
            value={amountGnot}
            onChange={(e) => setAmountGnot(e.target.value)}
          />

          <div className="quick-amounts">
            {["0.5", "1", "5", "10"].map((v) => (
              <button
                key={v}
                type="button"
                className="chip-btn mono"
                onClick={() => setAmountGnot(v)}
              >
                {v}
              </button>
            ))}
          </div>

          <label className="field-label">
            <span>Max slippage (%)</span>
          </label>
          <input
            type="number"
            min="0"
            max="50"
            step="0.5"
            className="text-input mono"
            value={slippagePct}
            onChange={(e) => setSlippagePct(e.target.value)}
          />

          {tab === "buy" && buyQuote && (
            <div className="quote-box mono">
              <div>
                <span className="muted">Est. shares out</span>
                <strong>{(buyQuote.sharesOut / UGNOT_PER_GNOT).toFixed(4)}</strong>
              </div>
              <div>
                <span className="muted">LP fee ({formatProb(market.feeBps)})</span>
                <span>{formatGnot(buyQuote.fee, 4)}</span>
              </div>
              <div>
                <span className="muted">New YES odds</span>
                <span>{formatProb(buyQuote.newYesProbBps)}</span>
              </div>
            </div>
          )}

          {tab === "sell" && sellQuote && (
            <div className="quote-box mono">
              <div>
                <span className="muted">Est. payout</span>
                <strong>{formatGnot(sellQuote.collateralOut, 4)}</strong>
              </div>
              <div>
                <span className="muted">LP fee ({formatProb(market.feeBps)})</span>
                <span>{formatGnot(sellQuote.fee, 4)}</span>
              </div>
              <div>
                <span className="muted">New YES odds</span>
                <span>{formatProb(sellQuote.newYesProbBps)}</span>
              </div>
            </div>
          )}

          <button
            type="button"
            className={`primary-btn ${sideYes ? "yes-bg" : "no-bg"}`}
            disabled={
              busy ||
              !isTradingOpen ||
              (tab === "buy" ? !buyQuote : !sellQuote || parsedUgnot > heldShares)
            }
            onClick={() => {
              if (tab === "buy" && buyQuote) {
                const minOut = Math.max(
                  1,
                  Math.floor((buyQuote.sharesOut * (10_000 - slipBps)) / 10_000)
                );
                void onBuy(sideYes, parsedUgnot, minOut);
              } else if (tab === "sell" && sellQuote) {
                const minOut = Math.max(
                  1,
                  Math.floor((sellQuote.collateralOut * (10_000 - slipBps)) / 10_000)
                );
                void onSell(sideYes, parsedUgnot, minOut);
              }
            }}
          >
            {!isTradingOpen
              ? "Trading Closed"
              : busy
              ? "Signing..."
              : tab === "buy"
              ? `Buy ${sideYes ? "YES" : "NO"}`
              : `Sell ${sideYes ? "YES" : "NO"}`}
          </button>
        </div>
      )}

      {tab === "liquidity" && (
        <div className="ticket-body">
          <div className="side-toggle">
            <button
              type="button"
              className={`side-btn ${lpMode === "add" ? "selected" : ""}`}
              onClick={() => setLpMode("add")}
            >
              Add LP
            </button>
            <button
              type="button"
              className={`side-btn ${lpMode === "remove" ? "selected" : ""}`}
              onClick={() => setLpMode("remove")}
            >
              Remove LP
            </button>
          </div>

          <label className="field-label">
            <span>{lpMode === "add" ? "Deposit (GNOT)" : "LP shares to burn"}</span>
            {lpMode === "remove" && position && (
              <button
                type="button"
                className="inline-link mono"
                onClick={() =>
                  setAmountGnot((position.lpShares / UGNOT_PER_GNOT).toFixed(4))
                }
              >
                Max {(position.lpShares / UGNOT_PER_GNOT).toFixed(2)}
              </button>
            )}
          </label>
          <input
            type="number"
            min="0.001"
            step="0.1"
            className="text-input mono"
            value={amountGnot}
            onChange={(e) => setAmountGnot(e.target.value)}
          />

          {lpMode === "add" && addLpQuote && (
            <div className="quote-box mono">
              <div>
                <span className="muted">Est. LP minted</span>
                <strong>{(addLpQuote.lpMinted / UGNOT_PER_GNOT).toFixed(4)}</strong>
              </div>
              {addLpQuote.refundShares > 0 && (
                <div>
                  <span className="muted">Skew refund ({addLpQuote.refundSide})</span>
                  <span>{(addLpQuote.refundShares / UGNOT_PER_GNOT).toFixed(4)}</span>
                </div>
              )}
            </div>
          )}

          {lpMode === "remove" && removeLpQuote && (
            <div className="quote-box mono">
              <div>
                <span className="muted">Merged GNOT out</span>
                <strong>{formatGnot(removeLpQuote.collateralOut, 4)}</strong>
              </div>
              <div>
                <span className="muted">Excess YES / NO</span>
                <span>
                  {(removeLpQuote.yesOut / UGNOT_PER_GNOT).toFixed(3)} /{" "}
                  {(removeLpQuote.noOut / UGNOT_PER_GNOT).toFixed(3)}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            className="primary-btn"
            disabled={
              busy ||
              !isTradingOpen ||
              (lpMode === "add"
                ? !addLpQuote
                : !removeLpQuote || parsedUgnot > (position?.lpShares ?? 0))
            }
            onClick={() => {
              if (lpMode === "add" && addLpQuote) {
                const minLP = Math.max(
                  1,
                  Math.floor((addLpQuote.lpMinted * (10_000 - slipBps)) / 10_000)
                );
                void onAddLiquidity(parsedUgnot, minLP);
              } else if (lpMode === "remove" && removeLpQuote) {
                void onRemoveLiquidity(parsedUgnot);
              }
            }}
          >
            {!isTradingOpen
              ? "Market Closed"
              : busy
              ? "Signing..."
              : lpMode === "add"
              ? "Add Liquidity"
              : "Remove Liquidity"}
          </button>
        </div>
      )}

      {tab === "resolve" && (
        <div className="ticket-body">
          {market.status === STATUS_OPEN && nowSec < market.closeTime && (
            <p className="muted">
              Optimistic resolution opens after close time. Anyone can post a{" "}
              <strong className="mono">{formatGnot(market.bondAmount)}</strong> bond to
              propose an outcome.
            </p>
          )}

          {market.status === STATUS_OPEN && nowSec >= market.closeTime && (
            <div className="stack">
              <p className="muted">
                Propose the final outcome with a refundable{" "}
                <strong className="mono">{formatGnot(market.bondAmount)}</strong> bond:
              </p>
              <button
                type="button"
                className="primary-btn yes-bg"
                disabled={busy}
                onClick={() => void onPropose(OUTCOME_YES)}
              >
                Propose YES ({formatGnot(market.bondAmount)})
              </button>
              <button
                type="button"
                className="primary-btn no-bg"
                disabled={busy}
                onClick={() => void onPropose(OUTCOME_NO)}
              >
                Propose NO ({formatGnot(market.bondAmount)})
              </button>
              <button
                type="button"
                className="secondary-btn"
                disabled={busy}
                onClick={() => void onPropose(OUTCOME_INVALID)}
              >
                Propose INVALID ({formatGnot(market.bondAmount)})
              </button>
            </div>
          )}

          {market.status === STATUS_PROPOSED && (
            <div className="stack">
              <div className="quote-box mono">
                <div>
                  <span className="muted">Proposed</span>
                  <strong>
                    {market.proposedOutcome === OUTCOME_YES
                      ? "YES"
                      : market.proposedOutcome === OUTCOME_NO
                      ? "NO"
                      : "INVALID"}
                  </strong>
                </div>
                <div>
                  <span className="muted">Bond posted</span>
                  <span>{formatGnot(market.proposerBond)}</span>
                </div>
              </div>
              {nowSec < market.disputeDeadline ? (
                <button
                  type="button"
                  className="primary-btn no-bg"
                  disabled={busy}
                  onClick={() => void onDispute()}
                >
                  Dispute Proposal ({formatGnot(market.bondAmount)})
                </button>
              ) : (
                <button
                  type="button"
                  className="primary-btn yes-bg"
                  disabled={busy}
                  onClick={() => void onFinalize()}
                >
                  Finalize Resolution
                </button>
              )}
            </div>
          )}

          {market.status === STATUS_DISPUTED && (
            <div className="stack">
              <div className="quote-box mono">
                <div>
                  <span className="muted">Arbiter tally (quorum {market.arbiterQuorum})</span>
                  <strong>
                    {market.yesVotes}Y / {market.noVotes}N / {market.invalidVotes}I
                  </strong>
                </div>
              </div>
              <div className="quick-amounts">
                <button
                  type="button"
                  className="chip-btn"
                  disabled={busy}
                  onClick={() => void onCastVote(OUTCOME_YES)}
                >
                  Vote YES
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  disabled={busy}
                  onClick={() => void onCastVote(OUTCOME_NO)}
                >
                  Vote NO
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  disabled={busy}
                  onClick={() => void onCastVote(OUTCOME_INVALID)}
                >
                  Vote INVALID
                </button>
              </div>
              {nowSec >= market.disputedAt + ARBITER_TIMEOUT_SEC && (
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={busy}
                  onClick={() => void onExpireDispute()}
                >
                  Expire Stalled Dispute (INVALID)
                </button>
              )}
            </div>
          )}

          {market.status === STATUS_RESOLVED && (
            <div className="stack">
              <div className="quote-box mono">
                <div>
                  <span className="muted">Final outcome</span>
                  <strong>{market.finalOutcomeLabel}</strong>
                </div>
                <div>
                  <span className="muted">Your est. claim</span>
                  <strong>{formatGnot(position?.estClaimable ?? 0, 4)}</strong>
                </div>
              </div>
              <button
                type="button"
                className="primary-btn yes-bg"
                disabled={busy || !position || position.claimed || position.estClaimable <= 0}
                onClick={() => void onClaim()}
              >
                {position?.claimed ? "Already Claimed" : "Claim Payout"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
