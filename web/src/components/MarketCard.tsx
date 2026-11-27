import {
  STATUS_DISPUTED,
  STATUS_OPEN,
  STATUS_PROPOSED,
  STATUS_RESOLVED,
  type MarketView,
} from "../types/verdict";
import { formatGnot, formatProb, formatRelativeTime } from "../lib/fpmmMath";

interface MarketCardProps {
  market: MarketView;
  onSelect: (id: number) => void;
}

export function MarketCard({ market, onSelect }: MarketCardProps) {
  const statusClass =
    market.status === STATUS_OPEN
      ? "badge-open"
      : market.status === STATUS_PROPOSED
      ? "badge-proposed"
      : market.status === STATUS_DISPUTED
      ? "badge-disputed"
      : "badge-resolved";

  const statusText =
    market.status === STATUS_RESOLVED
      ? `Resolved · ${market.finalOutcomeLabel}`
      : market.status === STATUS_PROPOSED
      ? `Proposed`
      : market.status === STATUS_DISPUTED
      ? "Disputed"
      : "Open";

  return (
    <button
      type="button"
      className="market-row"
      onClick={() => onSelect(market.id)}
    >
      <div className="market-row-main">
        <div className="market-row-meta">
          <span className="mono muted">#{market.id}</span>
          <span className="cat-pill">{market.category}</span>
          <span className={`status-badge ${statusClass}`}>{statusText}</span>
          <span className="mono muted">
            {market.status === STATUS_OPEN
              ? `Closes ${formatRelativeTime(market.closeTime)}`
              : `Ended ${formatRelativeTime(market.closeTime)}`}
          </span>
        </div>
        <div className="market-row-question">{market.question}</div>
      </div>

      <div className="market-row-odds">
        <div className="odds-numbers mono">
          <span className="yes-text">{formatProb(market.yesProbBps)}</span>
          <span className="muted"> / </span>
          <span className="no-text">{formatProb(market.noProbBps)}</span>
        </div>
        <div className="odds-bar-track" aria-hidden="true">
          <div
            className="odds-bar-yes"
            style={{ width: `${Math.min(96, Math.max(4, market.yesProbBps / 100))}%` }}
          />
        </div>
      </div>

      <div className="market-row-stats mono">
        <div>
          <span className="muted">Liquidity</span>
          <strong>{formatGnot(market.collateral, 1)}</strong>
        </div>
        <div>
          <span className="muted">Volume</span>
          <strong>{formatGnot(market.totalVolume, 1)}</strong>
        </div>
      </div>
    </button>
  );
}
