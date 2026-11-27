import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_NETWORK,
  type AppMode,
  type MarketView,
  type NetworkConfig,
  type Outcome,
  type PositionView,
  type PricePointView,
  type ProtocolStats,
} from "./types/verdict";
import {
  applyDemoAddLP,
  applyDemoBuy,
  applyDemoCreateMarket,
  applyDemoRemoveLP,
  applyDemoResolutionAction,
  applyDemoSell,
  computeDemoStats,
  createInitialDemoState,
  DEMO_ADDRESS,
  type DemoState,
} from "./lib/demoStore";
import {
  fetchClaimableBonds,
  fetchMarkets,
  fetchPosition,
  fetchPriceHistory,
  fetchStats,
} from "./lib/gnoRpc";
import { connectAdena, executeRealmCall, isAdenaInstalled } from "./lib/adena";
import { formatGnot, formatProb, shortAddr } from "./lib/fpmmMath";
import { MarketCard } from "./components/MarketCard";
import { ProbabilityChart } from "./components/ProbabilityChart";
import { TradeTicket } from "./components/TradeTicket";
import { CreateMarketModal } from "./components/CreateMarketModal";
import { PortfolioView } from "./components/PortfolioView";

type ActiveTab = "markets" | "portfolio";

export function App() {
  const [mode, setMode] = useState<AppMode>("demo");
  const [net, setNet] = useState<NetworkConfig>(DEFAULT_NETWORK);
  const [showNetConfig, setShowNetConfig] = useState(false);

  const [tab, setTab] = useState<ActiveTab>("markets");
  const [selectedMarketId, setSelectedMarketId] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [walletAddr, setWalletAddr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; msg: string } | null>(
    null
  );

  // Demo state
  const [demo, setDemo] = useState<DemoState>(() => createInitialDemoState());

  // Live RPC state
  const [liveStats, setLiveStats] = useState<ProtocolStats | null>(null);
  const [liveMarkets, setLiveMarkets] = useState<MarketView[]>([]);
  const [liveHistory, setLiveHistory] = useState<Record<number, PricePointView[]>>({});
  const [livePositions, setLivePositions] = useState<Record<number, PositionView>>({});
  const [liveClaimableBonds, setLiveClaimableBonds] = useState(0);
  const [liveError, setLiveError] = useState<string | null>(null);

  const notify = useCallback((kind: "ok" | "err", msg: string) => {
    setToast({ kind, msg });
  }, []);

  const refreshLive = useCallback(async () => {
    setLiveError(null);
    try {
      const [statsRes, mktsRes] = await Promise.all([
        fetchStats(net),
        fetchMarkets(net, 0, 50),
      ]);
      setLiveStats(statsRes);
      setLiveMarkets(mktsRes);

      if (walletAddr) {
        const [bonds, ...posList] = await Promise.all([
          fetchClaimableBonds(net, walletAddr),
          ...mktsRes.map((m) => fetchPosition(net, m.id, walletAddr)),
        ]);
        setLiveClaimableBonds(bonds);
        const nextMap: Record<number, PositionView> = {};
        for (const p of posList) {
          nextMap[p.marketId] = p;
        }
        setLivePositions(nextMap);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to reach onyx-1 RPC";
      setLiveError(msg);
    }
  }, [net, walletAddr]);

  useEffect(() => {
    if (mode === "live") {
      void refreshLive();
    }
  }, [mode, refreshLive]);

  useEffect(() => {
    if (mode !== "live" || selectedMarketId === null) return;
    let cancelled = false;
    void fetchPriceHistory(net, selectedMarketId)
      .then((pts) => {
        if (!cancelled) {
          setLiveHistory((prev) => ({ ...prev, [selectedMarketId]: pts }));
        }
      })
      .catch(() => {
        /* ignore chart fetch error if market not yet indexed */
      });
    return () => {
      cancelled = true;
    };
  }, [mode, net, selectedMarketId]);

  const activeAddress = mode === "demo" ? DEMO_ADDRESS : walletAddr;
  const stats = mode === "demo" ? computeDemoStats(demo) : liveStats;
  const markets = mode === "demo" ? demo.markets : liveMarkets;
  const positions = mode === "demo" ? demo.positions : livePositions;
  const claimableBonds =
    mode === "demo" ? demo.claimableBonds : liveClaimableBonds;

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const m of markets) {
      if (m.category) set.add(m.category);
    }
    return Array.from(set);
  }, [markets]);

  const filteredMarkets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return markets.filter((m) => {
      if (categoryFilter !== "All" && m.category !== categoryFilter) return false;
      if (q && !m.question.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [markets, categoryFilter, searchQuery]);

  const selectedMarket = useMemo(
    () => markets.find((m) => m.id === selectedMarketId) ?? null,
    [markets, selectedMarketId]
  );

  const handleConnectAdena = async () => {
    try {
      setBusy(true);
      const acct = await connectAdena();
      setWalletAddr(acct.address);
      setMode("live");
      notify("ok", `Connected ${shortAddr(acct.address)}`);
    } catch (err) {
      notify(
        "err",
        err instanceof Error ? err.message : "Could not connect Adena Wallet"
      );
    } finally {
      setBusy(false);
    }
  };

  const runLiveTx = async (
    func: string,
    args: string[],
    sendUgnot?: number,
    successMsg?: string
  ) => {
    if (!walletAddr) {
      throw new Error("Connect Adena Wallet first");
    }
    const hash = await executeRealmCall({
      caller: walletAddr,
      pkgPath: net.realmPath,
      func,
      args,
      sendUgnot,
    });
    notify("ok", `${successMsg ?? func} confirmed (${hash.slice(0, 10)}...)`);
    await refreshLive();
  };

  const withBusy = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="brand-btn"
            onClick={() => {
              setSelectedMarketId(null);
              setTab("markets");
            }}
          >
            <span className="brand-mark" aria-hidden="true" />
            <span>Verdict</span>
          </button>

          <nav className="nav-links">
            <button
              type="button"
              className={`nav-link ${tab === "markets" && selectedMarketId === null ? "active" : ""}`}
              onClick={() => {
                setSelectedMarketId(null);
                setTab("markets");
              }}
            >
              Markets
            </button>
            <button
              type="button"
              className={`nav-link ${tab === "portfolio" ? "active" : ""}`}
              onClick={() => {
                setSelectedMarketId(null);
                setTab("portfolio");
              }}
            >
              Portfolio
            </button>
          </nav>
        </div>

        <div className="topbar-right">
          <div className="mode-pill" role="group" aria-label="Execution mode">
            <button
              type="button"
              className={mode === "demo" ? "active" : ""}
              onClick={() => setMode("demo")}
            >
              Demo
            </button>
            <button
              type="button"
              className={mode === "live" ? "active" : ""}
              onClick={() => setMode("live")}
            >
              onyx-1
            </button>
          </div>

          <button
            type="button"
            className="secondary-btn compact"
            onClick={() => setShowNetConfig((v) => !v)}
          >
            Realm
          </button>

          <button
            type="button"
            className="secondary-btn compact"
            onClick={() => setShowCreateModal(true)}
          >
            + New Market
          </button>

          {mode === "live" ? (
            <button
              type="button"
              className="primary-btn compact"
              disabled={busy}
              onClick={() => void handleConnectAdena()}
            >
              {walletAddr
                ? shortAddr(walletAddr)
                : isAdenaInstalled()
                ? "Connect Adena"
                : "Install Adena"}
            </button>
          ) : (
            <span className="wallet-chip mono">{shortAddr(DEMO_ADDRESS)}</span>
          )}
        </div>
      </header>

      {showNetConfig && (
        <div className="config-drawer">
          <div className="config-grid">
            <label>
              <span className="muted">RPC Endpoint</span>
              <input
                type="text"
                className="text-input mono"
                value={net.rpcUrl}
                onChange={(e) => setNet({ ...net, rpcUrl: e.target.value })}
              />
            </label>
            <label>
              <span className="muted">Realm Path</span>
              <input
                type="text"
                className="text-input mono"
                value={net.realmPath}
                onChange={(e) => setNet({ ...net, realmPath: e.target.value })}
              />
            </label>
            <button
              type="button"
              className="primary-btn compact"
              onClick={() => {
                setShowNetConfig(false);
                if (mode === "live") void refreshLive();
              }}
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.kind === "err" ? "toast-err" : "toast-ok"}`}>
          <span>{toast.msg}</span>
          <button type="button" className="icon-btn" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}

      <main className="main-wrap">
        {mode === "live" && liveError && (
          <div className="banner-warn">
            <div>
              <strong>Unable to query `{net.realmPath}` on `{net.chainId}`:</strong>{" "}
              {liveError}. Deploy the realm or switch back to Demo Mode to test locally.
            </div>
            <button
              type="button"
              className="chip-btn"
              onClick={() => setMode("demo")}
            >
              Switch to Demo
            </button>
          </div>
        )}

        {selectedMarket ? (
          <div className="detail-wrap">
            <div className="detail-top">
              <button
                type="button"
                className="inline-link"
                onClick={() => setSelectedMarketId(null)}
              >
                Back to all markets
              </button>
              <a
                className="inline-link mono"
                href={`${net.gnowebBase}/${net.realmPath.replace("gno.land/", "")}:market/${selectedMarket.id}`}
                target="_blank"
                rel="noreferrer"
              >
                View on gnoweb
              </a>
            </div>

            <div className="detail-grid">
              <section className="detail-left">
                <div className="detail-meta mono">
                  <span>#{selectedMarket.id}</span>
                  <span className="cat-pill">{selectedMarket.category}</span>
                  <span>Fee {formatProb(selectedMarket.feeBps)}</span>
                  <span>Bond {formatGnot(selectedMarket.bondAmount, 1)}</span>
                </div>
                <h1 className="detail-title">{selectedMarket.question}</h1>
                {selectedMarket.description && (
                  <p className="detail-desc">{selectedMarket.description}</p>
                )}

                <ProbabilityChart
                  points={
                    mode === "demo"
                      ? demo.history[selectedMarket.id] ?? []
                      : liveHistory[selectedMarket.id] ?? []
                  }
                  currentYesProbBps={selectedMarket.yesProbBps}
                />

                <div className="metrics-row mono">
                  <div className="metric-cell">
                    <span className="muted">Collateral locked</span>
                    <strong>{formatGnot(selectedMarket.collateral)}</strong>
                  </div>
                  <div className="metric-cell">
                    <span className="muted">Cumulative volume</span>
                    <strong>{formatGnot(selectedMarket.totalVolume)}</strong>
                  </div>
                  <div className="metric-cell">
                    <span className="muted">LP fee pool</span>
                    <strong>{formatGnot(selectedMarket.feePool, 3)}</strong>
                  </div>
                  <div className="metric-cell">
                    <span className="muted">Total trades</span>
                    <strong>{selectedMarket.tradeCount}</strong>
                  </div>
                </div>

                {activeAddress && positions[selectedMarket.id] && (
                  <div className="pos-strip mono">
                    <span>
                      Your position: YES{" "}
                      <strong>
                        {(positions[selectedMarket.id].yesShares / 1_000_000).toFixed(3)}
                      </strong>
                    </span>
                    <span>
                      NO{" "}
                      <strong>
                        {(positions[selectedMarket.id].noShares / 1_000_000).toFixed(3)}
                      </strong>
                    </span>
                    <span>
                      LP{" "}
                      <strong>
                        {(positions[selectedMarket.id].lpShares / 1_000_000).toFixed(3)}
                      </strong>
                    </span>
                  </div>
                )}
              </section>

              <aside className="detail-right">
                <TradeTicket
                  market={selectedMarket}
                  position={positions[selectedMarket.id] ?? null}
                  busy={busy}
                  onBuy={(buyYes, grossUgnot, minSharesOut) =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        setDemo((s) =>
                          applyDemoBuy(s, selectedMarket.id, buyYes, grossUgnot)
                        );
                        notify("ok", `Bought ${buyYes ? "YES" : "NO"} shares`);
                      } else {
                        await runLiveTx(
                          "Buy",
                          [
                            String(selectedMarket.id),
                            String(buyYes),
                            String(minSharesOut),
                          ],
                          grossUgnot,
                          `Bought ${buyYes ? "YES" : "NO"}`
                        );
                      }
                    })
                  }
                  onSell={(sellYes, sharesIn, minCollateralOut) =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        setDemo((s) =>
                          applyDemoSell(s, selectedMarket.id, sellYes, sharesIn)
                        );
                        notify("ok", `Sold ${sellYes ? "YES" : "NO"} shares`);
                      } else {
                        await runLiveTx(
                          "Sell",
                          [
                            String(selectedMarket.id),
                            String(sellYes),
                            String(sharesIn),
                            String(minCollateralOut),
                          ],
                          0,
                          `Sold ${sellYes ? "YES" : "NO"}`
                        );
                      }
                    })
                  }
                  onAddLiquidity={(collateralUgnot, minLPMinted) =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        setDemo((s) =>
                          applyDemoAddLP(s, selectedMarket.id, collateralUgnot)
                        );
                        notify("ok", "Added pool liquidity");
                      } else {
                        await runLiveTx(
                          "AddLiquidity",
                          [String(selectedMarket.id), String(minLPMinted)],
                          collateralUgnot,
                          "Added liquidity"
                        );
                      }
                    })
                  }
                  onRemoveLiquidity={(lpShares) =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        setDemo((s) =>
                          applyDemoRemoveLP(s, selectedMarket.id, lpShares)
                        );
                        notify("ok", "Removed pool liquidity");
                      } else {
                        await runLiveTx(
                          "RemoveLiquidity",
                          [String(selectedMarket.id), String(lpShares)],
                          0,
                          "Removed liquidity"
                        );
                      }
                    })
                  }
                  onPropose={(outcome: Outcome) =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        setDemo((s) =>
                          applyDemoResolutionAction(
                            s,
                            "propose",
                            selectedMarket.id,
                            outcome
                          )
                        );
                        notify("ok", "Submitted outcome proposal");
                      } else {
                        await runLiveTx(
                          "ProposeOutcome",
                          [String(selectedMarket.id), String(outcome)],
                          selectedMarket.bondAmount,
                          "Submitted proposal"
                        );
                      }
                    })
                  }
                  onDispute={() =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        setDemo((s) =>
                          applyDemoResolutionAction(s, "dispute", selectedMarket.id)
                        );
                        notify("ok", "Disputed proposal");
                      } else {
                        await runLiveTx(
                          "DisputeOutcome",
                          [String(selectedMarket.id)],
                          selectedMarket.bondAmount,
                          "Disputed proposal"
                        );
                      }
                    })
                  }
                  onFinalize={() =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        setDemo((s) =>
                          applyDemoResolutionAction(s, "finalize", selectedMarket.id)
                        );
                        notify("ok", "Finalized market");
                      } else {
                        await runLiveTx(
                          "FinalizeResolution",
                          [String(selectedMarket.id)],
                          0,
                          "Finalized market"
                        );
                      }
                    })
                  }
                  onCastVote={(outcome: Outcome) =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        notify("err", "Arbiter voting requires live onyx-1 arbiter key");
                      } else {
                        await runLiveTx(
                          "CastArbiterVote",
                          [String(selectedMarket.id), String(outcome)],
                          0,
                          "Recorded arbiter vote"
                        );
                      }
                    })
                  }
                  onExpireDispute={() =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        notify("err", "7-day timeout applies on-chain");
                      } else {
                        await runLiveTx(
                          "ExpireDispute",
                          [String(selectedMarket.id)],
                          0,
                          "Expired stalled dispute"
                        );
                      }
                    })
                  }
                  onClaim={() =>
                    withBusy(async () => {
                      if (mode === "demo") {
                        setDemo((s) =>
                          applyDemoResolutionAction(s, "claim", selectedMarket.id)
                        );
                        notify("ok", "Claimed market payout");
                      } else {
                        await runLiveTx(
                          "Claim",
                          [String(selectedMarket.id)],
                          0,
                          "Claimed payout"
                        );
                      }
                    })
                  }
                />
              </aside>
            </div>
          </div>
        ) : tab === "portfolio" ? (
          <PortfolioView
            address={activeAddress}
            markets={markets}
            positions={positions}
            claimableBonds={claimableBonds}
            busy={busy}
            onSelectMarket={(id) => {
              setTab("markets");
              setSelectedMarketId(id);
            }}
            onClaimMarket={(id) =>
              withBusy(async () => {
                if (mode === "demo") {
                  setDemo((s) => applyDemoResolutionAction(s, "claim", id));
                  notify("ok", `Claimed market #${id}`);
                } else {
                  await runLiveTx("Claim", [String(id)], 0, `Claimed market #${id}`);
                }
              })
            }
            onClaimBonds={() =>
              withBusy(async () => {
                if (mode === "demo") {
                  setDemo((s) => applyDemoResolutionAction(s, "claimBonds"));
                  notify("ok", "Claimed dispute bonds");
                } else {
                  await runLiveTx("ClaimBonds", [], 0, "Claimed bonds");
                }
              })
            }
          />
        ) : (
          <div className="stack">
            <section className="hero-strip">
              <div>
                <h1>On-chain prediction markets with deterministic CPMM math</h1>
                <p className="muted">
                  Permissionless binary markets on Gno.land with 128-bit pool-favoring
                  reserves, bonded optimistic resolution, and M-of-N arbiter escalation.
                </p>
              </div>
              {stats && (
                <div className="stats-strip mono">
                  <div>
                    <span className="muted">Markets</span>
                    <strong>
                      {stats.marketCount} ({stats.resolvedMarketCount} resolved)
                    </strong>
                  </div>
                  <div>
                    <span className="muted">Locked</span>
                    <strong>{formatGnot(stats.totalCollateral, 1)}</strong>
                  </div>
                  <div>
                    <span className="muted">Volume</span>
                    <strong>{formatGnot(stats.totalVolume, 1)}</strong>
                  </div>
                  <div>
                    <span className="muted">Bond</span>
                    <strong>{formatGnot(stats.defaultBond, 1)}</strong>
                  </div>
                </div>
              )}
            </section>

            <div className="filter-bar">
              <div className="cat-row">
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip-btn ${categoryFilter === c ? "active" : ""}`}
                    onClick={() => setCategoryFilter(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <input
                type="search"
                className="text-input search-input"
                placeholder="Search markets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="market-list">
              {filteredMarkets.length === 0 ? (
                <div className="empty-panel">
                  <p className="muted">No markets match your filter.</p>
                </div>
              ) : (
                filteredMarkets.map((m) => (
                  <MarketCard
                    key={m.id}
                    market={m}
                    onSelect={(id) => setSelectedMarketId(id)}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {showCreateModal && (
        <CreateMarketModal
          busy={busy}
          onClose={() => setShowCreateModal(false)}
          onCreate={(input) =>
            withBusy(async () => {
              if (mode === "demo") {
                const res = applyDemoCreateMarket(demo, input);
                setDemo(res.state);
                setShowCreateModal(false);
                setSelectedMarketId(res.marketId);
                notify("ok", `Created market #${res.marketId}`);
              } else {
                await runLiveTx(
                  "CreateMarket",
                  [
                    input.question,
                    input.description,
                    input.category,
                    String(input.closeTimeUnix),
                    String(input.feeBps),
                    String(input.disputeWindowSec),
                  ],
                  input.depositUgnot,
                  "Created market"
                );
                setShowCreateModal(false);
              }
            })
          }
        />
      )}
    </div>
  );
}
