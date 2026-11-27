import {
  STATUS_RESOLVED,
  UGNOT_PER_GNOT,
  type MarketView,
  type PositionView,
} from "../types/verdict";
import { formatGnot, shortAddr } from "../lib/fpmmMath";

interface PortfolioViewProps {
  address: string | null;
  markets: MarketView[];
  positions: Record<number, PositionView>;
  claimableBonds: number;
  busy: boolean;
  onSelectMarket: (id: number) => void;
  onClaimMarket: (id: number) => Promise<void>;
  onClaimBonds: () => Promise<void>;
}

export function PortfolioView({
  address,
  markets,
  positions,
  claimableBonds,
  busy,
  onSelectMarket,
  onClaimMarket,
  onClaimBonds,
}: PortfolioViewProps) {
  if (!address) {
    return (
      <div className="empty-panel">
        <h2>Connect wallet to inspect positions</h2>
        <p className="muted">
          Connect Adena Wallet or switch to Demo Mode to view YES/NO shares, LP fees,
          and claimable resolution bonds.
        </p>
      </div>
    );
  }

  const rows = markets
    .map((m) => ({ market: m, pos: positions[m.id] }))
    .filter(
      ({ pos }) =>
        pos &&
        (pos.yesShares > 0 ||
          pos.noShares > 0 ||
          pos.lpShares > 0 ||
          pos.pendingFees > 0 ||
          pos.claimed)
    );

  return (
    <div className="stack">
      <div className="portfolio-banner">
        <div>
          <div className="muted">Connected account</div>
          <div className="mono">{shortAddr(address)}</div>
        </div>
        <div className="bond-box">
          <div>
            <span className="muted">Claimable bonds</span>
            <strong className="mono">{formatGnot(claimableBonds)}</strong>
          </div>
          <button
            type="button"
            className="primary-btn yes-bg"
            disabled={busy || claimableBonds <= 0}
            onClick={() => void onClaimBonds()}
          >
            Claim Bonds
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="empty-panel">
          <p className="muted">No active or historical positions found.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="pos-table">
            <thead>
              <tr>
                <th>Market</th>
                <th>Status</th>
                <th>YES</th>
                <th>NO</th>
                <th>LP</th>
                <th>LP Fees</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ market, pos }) => (
                <tr key={market.id}>
                  <td>
                    <button
                      type="button"
                      className="inline-link"
                      onClick={() => onSelectMarket(market.id)}
                    >
                      #{market.id} {market.question}
                    </button>
                  </td>
                  <td className="mono">
                    {market.status === STATUS_RESOLVED
                      ? `RESOLVED (${market.finalOutcomeLabel})`
                      : market.statusLabel}
                  </td>
                  <td className="mono">
                    {(pos.yesShares / UGNOT_PER_GNOT).toFixed(2)}
                  </td>
                  <td className="mono">
                    {(pos.noShares / UGNOT_PER_GNOT).toFixed(2)}
                  </td>
                  <td className="mono">
                    {(pos.lpShares / UGNOT_PER_GNOT).toFixed(2)}
                  </td>
                  <td className="mono">{formatGnot(pos.pendingFees, 3)}</td>
                  <td>
                    {pos.claimed ? (
                      <span className="muted mono">Claimed</span>
                    ) : market.status === STATUS_RESOLVED && pos.estClaimable > 0 ? (
                      <button
                        type="button"
                        className="chip-btn yes-text"
                        disabled={busy}
                        onClick={() => void onClaimMarket(market.id)}
                      >
                        Claim {formatGnot(pos.estClaimable, 2)}
                      </button>
                    ) : (
                      <span className="muted">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
